#!/usr/bin/env bash
# Install (or remove) a per-user LaunchAgent that serves this spike's static build on loopback.
# The server only listens on 127.0.0.1; put a private-network proxy in front of it separately.
#   serve/install.sh install [port]   build must exist (pnpm build)
#   serve/install.sh uninstall
# Logs go outside the repository, to ~/Library/Logs/betlab-site/.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
# SPIKE_LABEL lets a test install run beside the real one.
label="${SPIKE_LABEL:-org.betlab.site-spike}"
plist="$HOME/Library/LaunchAgents/$label.plist"
logdir="$HOME/Library/Logs/betlab-site"
domain="gui/$(id -u)"
cmd="${1:-install}"
port="${2:-18380}"

# One install or uninstall of a label at a time. Two overlapping installs would each write the
# plist and restart the job, and the earlier one would then unload the later one's healthy
# server because it does not carry its id.
# A dedicated guard process is the only holder of the lock: it opens the lock file itself, takes
# flock(2) on it, and exits (dropping the lock) as soon as this shell is gone, however the shell
# ended. No other process ever has the lock's descriptor, so a child of this shell that outlives
# it (a sleep, a curl) cannot keep the lock, and nothing is inferred from the environment.
lockfile="$logdir/.$label.lock"
guard=""
if [ "$cmd" = install ] || [ "$cmd" = uninstall ]; then
	mkdir -p "$logdir"
	lockdir="$(mktemp -d "${TMPDIR:-/tmp}/betlab-spike-lock.XXXXXX")"
	# Started as a plain background command so that this shell is its parent. It reports
	# "locked", "timeout" or "error" through a small state file.
	/usr/bin/perl -e '
		use Fcntl qw(:flock);
		my ($file, $wait, $statefile) = @ARGV;
		my $shell = getppid();
		sub report { open(my $s, ">", $statefile) or exit 1; print $s "$_[0]\n"; close($s); }
		open(my $fh, ">>", $file) or do { report("error"); exit 1 };
		my $deadline = time + $wait;
		until (flock($fh, LOCK_EX | LOCK_NB)) {
			exit 1 if getppid() != $shell;
			if (time >= $deadline) { report("timeout"); exit 75 }
			select(undef, undef, undef, 0.2);
		}
		report("locked");
		# Hold the lock for exactly as long as the shell that started us is our parent.
		select(undef, undef, undef, 0.1) while getppid() == $shell;
	' "$lockfile" "${SPIKE_LOCK_WAIT:-180}" "$lockdir/state" &
	guard=$!
	trap '[ -n "$guard" ] && kill "$guard" 2>/dev/null || true' EXIT
	while [ ! -s "$lockdir/state" ] && kill -0 "$guard" 2>/dev/null; do
		sleep 0.1
	done
	state="$(cat "$lockdir/state" 2>/dev/null || true)"
	rm -rf "${lockdir:?}"
	if [ "$state" != locked ]; then
		if [ "$state" = timeout ]; then
			echo "another install of $label still holds $lockfile (waited ${SPIKE_LOCK_WAIT:-180} s) — nothing changed" >&2
			exit 75
		fi
		echo "could not take the lock $lockfile — nothing changed" >&2
		exit 1
	fi
fi

# PID of this label's running job, empty when it is not loaded or not running.
job_pid() {
	launchctl print "$domain/$label" 2>/dev/null | awk '$1 == "pid" && $2 == "=" { print $3; exit }'
}
# PID listening on the port, empty when the port is free.
port_pid() {
	lsof -nP -ti "tcp:$port" -sTCP:LISTEN 2>/dev/null | head -n 1 || true
}

case "$cmd" in
install)
	node_bin="$(command -v node)"
	[ -f "$here/build/index.html" ] || { echo "no build/index.html — run pnpm build first" >&2; exit 1; }

	# Refuse before changing anything when someone else holds the port: the new server could not
	# bind, and that other process answering /healthz must not pass for a successful install.
	holder="$(port_pid)"
	if [ -n "$holder" ] && [ "$holder" != "$(job_pid)" ]; then
		echo "port $port is already in use by pid $holder, which is not $label — nothing changed" >&2
		exit 1
	fi

	# Each install gets its own id; /healthz echoes it, so we can tell our server from any other.
	id="$(uuidgen | tr 'A-Z' 'a-z')"
	mkdir -p "$logdir" "$(dirname "$plist")"
	cat >"$plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array>
    <string>$node_bin</string>
    <string>$here/serve/serve.mjs</string>
    <string>--root</string><string>$here/build</string>
    <string>--port</string><string>$port</string>
    <string>--log</string><string>$logdir/$label-access.log</string>
    <string>--id</string><string>$id</string>
  </array>
  <key>WorkingDirectory</key><string>$here</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$logdir/$label-server.log</string>
  <key>StandardErrorPath</key><string>$logdir/$label-server.log</string>
</dict>
</plist>
EOF
	launchctl bootout "$domain/$label" 2>/dev/null || true
	# bootout returns before the old job is gone; wait for it, because an immediate bootstrap
	# fails with error 5 and a still-loaded old job would look like a successful install.
	for _ in 1 2 3 4 5 6 7 8 9 10; do
		launchctl print "$domain/$label" >/dev/null 2>&1 || break
		sleep 1
	done
	registered=0
	for _ in 1 2 3 4 5; do
		if launchctl bootstrap "$domain" "$plist" 2>/dev/null; then
			registered=1
			break
		fi
		sleep 2
	done
	[ "$registered" = 1 ] || { echo "bootstrap failed: $label was not registered" >&2; exit 1; }

	# The server takes a few seconds to listen under launchd. Success means THIS install's server
	# answers: the id must match, and the port's listener must be the job launchd started.
	ours() {
		[ "$(curl -fsS -m 3 "http://127.0.0.1:$port/healthz" 2>/dev/null || true)" = "ok $id" ] &&
			[ -n "$(job_pid)" ] && [ "$(port_pid)" = "$(job_pid)" ]
	}
	for _ in $(seq 1 15); do
		ours && break
		sleep 1
	done
	if ! ours; then
		# Do not leave a KeepAlive job restarting a server that cannot start.
		launchctl bootout "$domain/$label" 2>/dev/null || true
		echo "$label is not the server answering on 127.0.0.1:$port and was unloaded (see $logdir/$label-server.log)" >&2
		exit 1
	fi
	echo "installed $label on http://127.0.0.1:$port (log: $logdir)"
	;;
uninstall)
	launchctl bootout "$domain/$label" 2>/dev/null || true
	rm -f "$plist"
	echo "removed $label"
	;;
*)
	echo "usage: $0 install [port] | uninstall" >&2
	exit 2
	;;
esac
