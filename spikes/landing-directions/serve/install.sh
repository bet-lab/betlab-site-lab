#!/usr/bin/env bash
# Install (or remove) a per-user LaunchAgent that serves this spike's static build on loopback.
# The server only listens on 127.0.0.1; put a private-network proxy in front of it separately.
#   serve/install.sh install [port]   build must exist (pnpm build)
#   serve/install.sh uninstall
# Logs go outside the repository, to ~/Library/Logs/betlab-site/.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
label="org.betlab.site-spike"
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
    <string>--log</string><string>$logdir/spike-access.log</string>
  </array>
  <key>WorkingDirectory</key><string>$here</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$logdir/spike-server.log</string>
  <key>StandardErrorPath</key><string>$logdir/spike-server.log</string>
</dict>
</plist>
EOF
	launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
	# bootout returns before the old job is gone; an immediate bootstrap then fails with error 5.
	for _ in 1 2 3 4 5; do
		launchctl bootstrap "gui/$(id -u)" "$plist" 2>/dev/null && break
		sleep 2
	done
	launchctl print "gui/$(id -u)/$label" >/dev/null 2>&1 || { echo "bootstrap failed" >&2; exit 1; }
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
