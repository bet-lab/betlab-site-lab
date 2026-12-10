#!/usr/bin/env bash
# Install (or remove) a per-user LaunchAgent that serves the spike's static build on loopback.
# The server only listens on 127.0.0.1; put a private-network proxy in front of it separately.
#   serve/install.sh install [port]
#   serve/install.sh uninstall
# By default the job serves the preview home, outside every checkout (see serve/README.md):
#   <home>/serve/serve.mjs runs with --root <home>/build and --media <home>/media (first), where
#   <home> is SPIKE_PREVIEW or ~/Library/Application Support/betlab-site-preview. serve/deploy.mjs
#   fills it; install refuses until a deploy has put the server and a build there.
# SPIKE_CHECKOUT=1 serves this checkout's own build/ with this checkout's server instead (a test
# install of unmerged server or page code; build must exist: pnpm build).
# Logs go outside the repository, to ~/Library/Logs/betlab-site/.
# Board state (/api/board) goes to ~/Library/Application Support/betlab-site/ (SPIKE_STATE overrides).
# SPIKE_MEDIA (folders joined with ':') passes each as --media: more folders to take a picture or
# film from when the build lacks it (see serve.mjs), after the preview home's media.
# SPIKE_TASTE (one folder) passes it as --taste: the style canvases kept outside the repository,
# served under /refs/taste/ (see serve.mjs).
# A reinstall keeps the label's current --taste folder and extra --media folders when SPIKE_TASTE or
# SPIKE_MEDIA is not set at all; set one (empty to drop it) to change it.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
# The preview home, unless this is a checkout install.
preview=""
if [ "${SPIKE_CHECKOUT:-}" != 1 ]; then
	preview="${SPIKE_PREVIEW:-$HOME/Library/Application Support/betlab-site-preview}"
	# without a slash at the end, so the plist names the server as serve/deploy.mjs looks for it
	while [ "$preview" != / ] && [ "${preview%/}" != "$preview" ]; do preview="${preview%/}"; done
fi
# SPIKE_LABEL lets a test install run beside the real one.
label="${SPIKE_LABEL:-org.betlab.site-spike}"
plist="$HOME/Library/LaunchAgents/$label.plist"
logdir="$HOME/Library/Logs/betlab-site"
# SPIKE_STATE lets a test install keep its board state apart from the real one.
statedir="${SPIKE_STATE:-$HOME/Library/Application Support/betlab-site}"
domain="gui/$(id -u)"
cmd="${1:-install}"
port="${2:-18380}"

# ── Lock ──────────────────────────────────────────────────────────────────────────────────────
# One install or uninstall of a label at a time. Two overlapping installs would each write the
# plist and restart the job, and the earlier one would then unload the later one's healthy
# server because it does not carry its id.
#
# The lock is flock(2) on the file open as fd 9 of THIS shell, so it is held exactly while
#   (1) this shell is alive, or
#   (2) a state-changing command it started is still running, even if the shell was killed.
# Rule for everything below, which makes (2) true and nothing else:
#   - state-changing commands (launchctl bootout/bootstrap, mkdir, the plist write/mv/rm) inherit fd 9;
#   - every other command runs with fd 9 closed: `cmd … 9>&-`, and every command substitution
#     starts with `exec 9>&-;`. A sleep or curl that outlives a killed shell holds nothing.
# Nothing is inferred from the environment or from a parent's command line.
lockfile="$logdir/.$label.lock"
if [ "$cmd" = install ] || [ "$cmd" = uninstall ]; then
	mkdir -p "$logdir"
	exec 9>>"$lockfile"
	# perl only places the flock on our fd 9 and exits; the lock stays with the open file.
	/usr/bin/perl -e '
		use Fcntl qw(:flock);
		open(my $fh, ">&=", 9) or die "cannot use fd 9: $!\n";
		my $deadline = time + $ARGV[0];
		until (flock($fh, LOCK_EX | LOCK_NB)) {
			exit 75 if time >= $deadline;
			select(undef, undef, undef, 0.2);
		}
	' "${SPIKE_LOCK_WAIT:-180}" || {
		rc=$?
		if [ "$rc" = 75 ]; then
			echo "another install of $label still holds $lockfile (waited ${SPIKE_LOCK_WAIT:-180} s) — nothing changed" >&2
		else
			echo "could not take the lock $lockfile — nothing changed" >&2
		fi
		exit "$rc"
	}
fi

# Read-only helpers. Call them only as "$( exec 9>&-; helper )".
# PID of this label's running job, empty when it is not loaded or not running.
job_pid() {
	launchctl print "$domain/$label" 2>/dev/null | awk '$1 == "pid" && $2 == "=" { print $3; exit }'
}
# PID listening on the port, empty when the port is free.
port_pid() {
	lsof -nP -ti "tcp:$port" -sTCP:LISTEN 2>/dev/null | head -n 1 || true
}

# A folder that goes into the plist: absolute, without a ".." part (the server takes none), and with
# no character the plist cannot hold as is (& < > and control characters, looked at as bytes whatever
# the locale: C0, DEL and the C1 controls as UTF-8 encodes them (0xC2 0x80-0x9F); perl runs with an
# empty environment, so no PERL_UNICODE or PERL5OPT makes it read the argument as characters).
# Stops the install, before anything changed, when the folder is not fit. $1 names it in the message.
check_dir() {
	case "$2" in
	/*) ;;
	*) echo "$1: $2 is not an absolute path — nothing changed" >&2; exit 1 ;;
	esac
	case "/$2/" in
	*/../*) echo "$1: $2 has \"..\" — give the folder without it; nothing changed" >&2; exit 1 ;;
	esac
	if ! /usr/bin/env -i /usr/bin/perl -e 'exit(($ARGV[0] =~ /[&<>\x00-\x1f\x7f]|\xc2[\x80-\x9f]/) ? 1 : 0)' "$2" 9>&-; then
		echo "$1: $2 has a character the plist cannot hold as is — nothing changed" >&2
		exit 1
	fi
}

case "$cmd" in
install)
	node_bin="$( exec 9>&-; command -v node )"
	if [ -n "$preview" ]; then
		check_dir SPIKE_PREVIEW "$preview"
		server="$preview/serve/serve.mjs"
		root="$preview/build"
		workdir="$preview"
		[ -f "$server" ] && [ -f "$root/index.html" ] || {
			echo "the preview home $preview has no server or build yet — run node serve/deploy.mjs first (SPIKE_CHECKOUT=1 serves this checkout's build instead); nothing changed" >&2
			exit 1
		}
	else
		server="$here/serve/serve.mjs"
		root="$here/build"
		workdir="$here"
		[ -f "$root/index.html" ] || { echo "no build/index.html — run pnpm build first" >&2; exit 1; }
	fi

	# What the label runs with now, for the options a reinstall keeps (see the top): the folders after
	# --taste and --media in the current plist, one per line as "taste <dir>" / "media <dir>". A plist
	# that cannot be read keeps nothing.
	current=""
	if [ -f "$plist" ] && { [ -z "${SPIKE_TASTE+set}" ] || [ -z "${SPIKE_MEDIA+set}" ]; }; then
		current="$( exec 9>&-; plutil -convert json -o - "$plist" 2>/dev/null | "$node_bin" -e '
			let s = ""; process.stdin.on("data", (c) => (s += c)).on("end", () => {
				let a = [];
				try { a = JSON.parse(s).ProgramArguments ?? []; } catch {}
				for (let i = 0; i + 1 < a.length; i++) {
					if (a[i] === "--taste") console.log(`taste ${a[++i]}`);
					else if (a[i] === "--media") console.log(`media ${a[++i]}`);
				}
			});' 2>/dev/null || true )"
	fi
	if [ -z "${SPIKE_TASTE+set}" ]; then
		SPIKE_TASTE="$( exec 9>&-; printf '%s\n' "$current" | sed -n 's/^taste //p' | head -n 1 )"
		[ -z "$SPIKE_TASTE" ] || echo "keeping --taste $SPIKE_TASTE from the current plist (set SPIKE_TASTE to change it)"
	fi
	if [ -z "${SPIKE_MEDIA+set}" ]; then
		SPIKE_MEDIA=""
		while IFS= read -r line; do
			dir="${line#media }"
			case "$line" in media\ *) ;; *) continue ;; esac
			# the preview home's media is put first below anyway
			[ -n "$preview" ] && [ "$dir" = "$preview/media" ] && continue
			SPIKE_MEDIA="${SPIKE_MEDIA:+$SPIKE_MEDIA:}$dir"
		done <<<"$current"
		[ -z "$SPIKE_MEDIA" ] || echo "keeping --media $SPIKE_MEDIA from the current plist (set SPIKE_MEDIA to change it)"
	fi

	# Refuse before changing anything when someone else holds the port: the new server could not
	# bind, and that other process answering /healthz must not pass for a successful install.
	holder="$( exec 9>&-; port_pid )"
	if [ -n "$holder" ] && [ "$holder" != "$( exec 9>&-; job_pid )" ]; then
		echo "port $port is already in use by pid $holder, which is not $label — nothing changed" >&2
		exit 1
	fi

	# --media folders, one pair of plist strings each: the preview home's media first, then SPIKE_MEDIA.
	# A name the plist would need escaped is refused before anything changes (and the whole plist is
	# checked below before it replaces the old one); a folder that is not there yet is allowed (the
	# server skips it).
	media_args=""
	media_count=0
	rest="${preview:+$preview/media:}${SPIKE_MEDIA:-}"
	while [ -n "$rest" ]; do
		dir="${rest%%:*}"
		case "$rest" in *:*) rest="${rest#*:}" ;; *) rest="" ;; esac
		[ -n "$dir" ] || continue
		check_dir SPIKE_MEDIA "$dir"
		media_count=$((media_count + 1))
		# the server takes at most eight (serve.mjs MEDIA_MAX) and would not start with more
		if [ "$media_count" -gt 8 ]; then echo "SPIKE_MEDIA: more than 8 folders — nothing changed" >&2; exit 1; fi
		[ -d "$dir" ] || echo "SPIKE_MEDIA: $dir is not a folder yet; the server skips it until it is" >&2
		media_args="$media_args
    <string>--media</string><string>$dir</string>"
	done

	# The style canvases' folder (--taste), checked as a --media folder is.
	taste_args=""
	if [ -n "${SPIKE_TASTE:-}" ]; then
		dir="$SPIKE_TASTE"
		check_dir SPIKE_TASTE "$dir"
		[ -d "$dir" ] || echo "SPIKE_TASTE: $dir is not a folder yet; the list stays empty until it is" >&2
		taste_args="
    <string>--taste</string><string>$dir</string>"
	fi

	# Each install gets its own id; /healthz echoes it, so we can tell our server from any other.
	id="$( exec 9>&-; uuidgen | tr 'A-Z' 'a-z' )"
	plist_text="$( exec 9>&-; cat <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array>
    <string>$node_bin</string>
    <string>$server</string>
    <string>--root</string><string>$root</string>
    <string>--port</string><string>$port</string>
    <string>--log</string><string>$logdir/$label-access.log</string>
    <string>--id</string><string>$id</string>
    <string>--state</string><string>$statedir</string>$media_args$taste_args
  </array>
  <key>WorkingDirectory</key><string>$workdir</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$logdir/$label-server.log</string>
  <key>StandardErrorPath</key><string>$logdir/$label-server.log</string>
</dict>
</plist>
EOF
)"
	# A plist launchd cannot read (a path in bytes it cannot take, say) would leave no job at all once
	# the old one is unloaded below: it is checked before anything is written, while the old one still runs.
	if ! printf '%s\n' "$plist_text" 9>&- | plutil -lint -s - >/dev/null 2>&1 9>&-; then
		echo "the new plist for $label would not be valid (a path it cannot hold?) — nothing changed" >&2
		exit 1
	fi
	mkdir -p "${plist%/*}"
	# Written beside the target and moved into place, so launchd never reads half a file. The folder is
	# the user's own: what this guards against is another run of this installer (held off by the lock)
	# and what a killed run left behind, not another process of the same user writing there, which could
	# change the live plist directly anyway.
	# The write holds the lock too: a writer that outlived a killed install must not change the file
	# after the next install has checked it. Written only as a new file (O_CREAT|O_EXCL): whatever stood
	# at that name (a link to the live plist, say) is removed first, and anything put there since (a
	# link, a FIFO) makes the write fail instead of being followed or opened.
	rm -f "$plist.new"
	if ! printf '%s\n' "$plist_text" 9>&- | /usr/bin/env -i /usr/bin/perl -e '
		use Fcntl;
		sysopen(my $fh, $ARGV[0], O_WRONLY | O_CREAT | O_EXCL, 0644) or exit 1;
		local $/;
		my $text = <STDIN>;
		print {$fh} $text or exit 1;
		close($fh) or exit 1;
	' "$plist.new"; then
		echo "could not write $plist.new (something was put at that name meanwhile?) — the old plist is unchanged" >&2
		exit 1
	fi
	mv -f "$plist.new" "$plist"
	launchctl bootout "$domain/$label" 2>/dev/null || true
	# bootout returns before the old job is gone; wait for it, because an immediate bootstrap
	# fails with error 5 and a still-loaded old job would look like a successful install.
	for _ in 1 2 3 4 5 6 7 8 9 10; do
		launchctl print "$domain/$label" >/dev/null 2>&1 9>&- || break
		sleep 1 9>&-
	done
	registered=0
	for _ in 1 2 3 4 5; do
		if launchctl bootstrap "$domain" "$plist" 2>/dev/null; then
			registered=1
			break
		fi
		sleep 2 9>&-
	done
	[ "$registered" = 1 ] || { echo "bootstrap failed: $label was not registered" >&2; exit 1; }

	# The server takes a few seconds to listen under launchd. Success means THIS install's server
	# answers: the id must match, and the port's listener must be the job launchd started.
	ours() {
		local job
		[ "$( exec 9>&-; curl -fsS -m 3 "http://127.0.0.1:$port/healthz" 2>/dev/null || true )" = "ok $id" ] || return 1
		job="$( exec 9>&-; job_pid )"
		[ -n "$job" ] && [ "$( exec 9>&-; port_pid )" = "$job" ]
	}
	for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
		ours && break
		sleep 1 9>&-
	done
	if ! ours; then
		# Do not leave a KeepAlive job restarting a server that cannot start.
		launchctl bootout "$domain/$label" 2>/dev/null || true
		echo "$label is not the server answering on 127.0.0.1:$port and was unloaded (see $logdir/$label-server.log)" >&2
		exit 1
	fi
	echo "installed $label on http://127.0.0.1:$port, serving $root (log: $logdir)"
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
