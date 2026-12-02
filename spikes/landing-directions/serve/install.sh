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
cmd="${1:-install}"
port="${2:-18380}"

case "$cmd" in
install)
	node_bin="$(command -v node)"
	[ -f "$here/build/index.html" ] || { echo "no build/index.html — run pnpm build first" >&2; exit 1; }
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
	launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
	# bootout returns before the old job is gone; wait for it, because an immediate bootstrap
	# fails with error 5 and a still-loaded old job would look like a successful install.
	for _ in 1 2 3 4 5 6 7 8 9 10; do
		launchctl print "gui/$(id -u)/$label" >/dev/null 2>&1 || break
		sleep 1
	done
	registered=0
	for _ in 1 2 3 4 5; do
		if launchctl bootstrap "gui/$(id -u)" "$plist" 2>/dev/null; then
			registered=1
			break
		fi
		sleep 2
	done
	[ "$registered" = 1 ] || { echo "bootstrap failed: $label was not registered" >&2; exit 1; }
	# The server takes a few seconds to listen under launchd; report only once it answers.
	for _ in $(seq 1 15); do
		curl -fsS -o /dev/null "http://127.0.0.1:$port/healthz" 2>/dev/null && break
		sleep 1
	done
	if ! curl -fsS -o /dev/null "http://127.0.0.1:$port/healthz" 2>/dev/null; then
		# Do not leave a KeepAlive job restarting a server that cannot start.
		launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
		echo "$label did not answer on 127.0.0.1:$port and was unloaded (see $logdir/$label-server.log)" >&2
		exit 1
	fi
	echo "installed $label on http://127.0.0.1:$port (log: $logdir)"
	;;
uninstall)
	launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
	rm -f "$plist"
	echo "removed $label"
	;;
*)
	echo "usage: $0 install [port] | uninstall" >&2
	exit 2
	;;
esac
