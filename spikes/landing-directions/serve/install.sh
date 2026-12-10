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
# SPIKE_MEDIA is not set at all; set one (empty to drop it) to change it. A plist that serves a preview
# home names it in EnvironmentVariables SPIKE_PREVIEW_HOME, so a reinstall onto another home knows the
# old home's media/ for what it is and does not keep it as an extra folder.
# The new server must answer /healthz and the board page (/sites/betlab/board/), first in a trial run
# beside the old job and then as the job; otherwise the old plist and job are put back.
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
# PID listening on the port ($1, else this install's), empty when the port is free.
port_pid() {
	lsof -nP -ti "tcp:${1:-$port}" -sTCP:LISTEN 2>/dev/null | head -n 1 || true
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
		# the home as its real path, links resolved, so the plist names it as serve/deploy.mjs finds it
		if [ -d "$preview" ]; then preview="$( exec 9>&-; cd "$preview" && pwd -P )"; fi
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
	# --taste and --media in the current plist, one per line as "taste <dir>" / "media <dir>". When a
	# value is to be kept, a plist that cannot be read stops the install: keeping nothing would drop it.
	current=""
	if [ -f "$plist" ] && { [ -z "${SPIKE_TASTE+set}" ] || [ -z "${SPIKE_MEDIA+set}" ]; }; then
		if ! current="$( exec 9>&-; plutil -convert json -o - "$plist" 2>/dev/null | "$node_bin" -e '
			let s = ""; process.stdin.on("data", (c) => (s += c)).on("end", () => {
				const j = JSON.parse(s);
				const a = j.ProgramArguments;
				if (!Array.isArray(a) || !a.every((x) => typeof x === "string")) process.exit(1);
				// the preview home the label serves now, as its plist names it (see the top): its own media/ is not an extra folder
				const mark = j.EnvironmentVariables?.SPIKE_PREVIEW_HOME;
				const own = typeof mark === "string" && mark !== "" ? `${mark}/media` : null;
				for (let i = 0; i + 1 < a.length; i++) {
					if (a[i] === "--taste") console.log(`taste ${a[++i]}`);
					else if (a[i] === "--media" && a[++i] !== own) console.log(`media ${a[i]}`);
				}
			});' 2>/dev/null )"; then
			echo "cannot read the arguments of the current $plist to keep its --taste and --media — set SPIKE_TASTE and SPIKE_MEDIA (empty to drop) to say what it gets; nothing changed" >&2
			exit 1
		fi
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
	# the same folders as arguments, for the trial run below
	trial_args=()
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
		trial_args+=(--media "$dir")
	done

	# The style canvases' folder (--taste), checked as a --media folder is.
	taste_args=""
	if [ -n "${SPIKE_TASTE:-}" ]; then
		dir="$SPIKE_TASTE"
		check_dir SPIKE_TASTE "$dir"
		[ -d "$dir" ] || echo "SPIKE_TASTE: $dir is not a folder yet; the list stays empty until it is" >&2
		taste_args="
    <string>--taste</string><string>$dir</string>"
		trial_args+=(--taste "$dir")
	fi

	# Each install gets its own id; /healthz echoes it, so we can tell our server from any other.
	id="$( exec 9>&-; uuidgen | tr 'A-Z' 'a-z' )"

	# A trial run of the new server, on a free port and without board state, while the old job still
	# runs: a server that cannot start (a file missing from the preview home, say) stops the install
	# here, before the old job is touched.
	trial_port="$( exec 9>&-; "$node_bin" -e 'const s = require("net").createServer().listen(0, "127.0.0.1", () => { console.log(s.address().port); s.close(); })' )"
	trial_log="$( exec 9>&-; mktemp "${TMPDIR:-/tmp}/spike-trial.XXXXXX" )"
	"$node_bin" "$server" --root "$root" --port "$trial_port" --id "trial-$id" ${trial_args[@]+"${trial_args[@]}"} >"$trial_log" 2>&1 9>&- &
	trial_pid=$!
	trap 'kill "$trial_pid" 2>/dev/null || true' EXIT
	trial_ok=0
	for _ in {1..40}; do
		if [ "$( exec 9>&-; curl -fsS -m 2 "http://127.0.0.1:$trial_port/healthz" 2>/dev/null || true )" = "ok trial-$id" ]; then
			trial_ok=1
			break
		fi
		kill -0 "$trial_pid" 2>/dev/null || break
		sleep 0.25 9>&-
	done
	# answering /healthz is not enough: the board page must come from the build (a build or server that
	# lost its pages would still answer /healthz)
	# (curl must also succeed: a page whose body breaks off after a 200 header still prints 200)
	trial_board=""
	if [ "$trial_ok" = 1 ]; then
		if ! trial_board="$( exec 9>&-; curl -sS -m 5 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$trial_port/sites/betlab/board/" 2>/dev/null )"; then
			trial_board="${trial_board:-000}, broken off,"
		fi
		[ "$trial_board" = 200 ] || trial_ok=0
	fi
	kill "$trial_pid" 2>/dev/null || true
	wait "$trial_pid" 2>/dev/null || true
	trap - EXIT
	if [ "$trial_ok" != 1 ]; then
		if [ -n "$trial_board" ]; then
			echo "the new server started, but its board page /sites/betlab/board/ answers ${trial_board} in a trial run on port $trial_port (not 200) — nothing changed. Its output:" >&2
		else
			echo "the new server does not start (a trial run on port $trial_port gave no answer) — nothing changed. Its output:" >&2
		fi
		sed 's/^/  /' "$trial_log" >&2 9>&- || true
		rm -f "$trial_log"
		exit 1
	fi
	rm -f "$trial_log"
	mark_xml=""
	if [ -n "$preview" ]; then
		mark_xml="
  <key>EnvironmentVariables</key>
  <dict><key>SPIKE_PREVIEW_HOME</key><string>$preview</string></dict>"
	fi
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
  <key>WorkingDirectory</key><string>$workdir</string>$mark_xml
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
	# The plist this replaces, kept (outside LaunchAgents) until the new job answers, and whether its job
	# was loaded: a new job that does not come up gives way to the old one again.
	prev="$logdir/.$label.plist.prev"
	rm -f "$prev"
	had_old=0
	# the old job's port and id ("-" when its plist does not say), to know it is that job answering again
	old_port="-"
	old_id="-"
	if [ -f "$plist" ]; then
		cp -p "$plist" "$prev"
		had_old=1
		old="$( exec 9>&-; plutil -convert json -o - "$prev" 2>/dev/null | "$node_bin" -e '
			let s = ""; process.stdin.on("data", (c) => (s += c)).on("end", () => {
				let a = [];
				try { a = JSON.parse(s).ProgramArguments; } catch {}
				if (!Array.isArray(a)) a = [];
				const v = (k) => { const i = a.indexOf(k); const x = i >= 0 ? a[i + 1] : ""; return typeof x === "string" && /^[^\s]+$/.test(x) ? x : "-"; };
				console.log(`${v("--port")} ${v("--id")}`);
			});' 2>/dev/null || true )"
		case "$old" in
		?*\ ?*) old_port="${old%% *}"; old_id="${old#* }" ;;
		esac
		case "$old_port" in *[!0-9]*|"") old_port="-" ;; esac
	fi
	was_loaded=0
	if launchctl print "$domain/$label" >/dev/null 2>&1 9>&-; then was_loaded=1; fi
	mv -f "$plist.new" "$plist"
	# bootout returns before the old job is gone; wait for it, because an immediate bootstrap
	# fails with error 5 and a still-loaded old job would look like a successful install.
	unload() {
		launchctl bootout "$domain/$label" 2>/dev/null || true
		for _ in 1 2 3 4 5 6 7 8 9 10; do
			launchctl print "$domain/$label" >/dev/null 2>&1 9>&- || break
			sleep 1 9>&-
		done
	}
	load() {
		for _ in 1 2 3 4 5; do
			launchctl bootstrap "$domain" "$plist" 2>/dev/null && return 0
			sleep 2 9>&-
		done
		return 1
	}
	# Put the old plist and job back after the new one failed ($1 says how).
	restore() {
		unload
		if [ "$had_old" = 1 ]; then
			mv -f "$prev" "$plist"
			if [ "$was_loaded" = 1 ]; then
				local back=0 p="$port" answer want job
				[ "$old_port" = - ] || p="$old_port"
				# that job itself: its own id ("ok" alone when the old plist gave none), from the process
				# launchd started for it, so another server on that port does not pass for it
				want="ok"
				[ "$old_id" = - ] || want="ok $old_id"
				if load; then
					for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
						answer="$( exec 9>&-; curl -fsS -m 3 "http://127.0.0.1:$p/healthz" 2>/dev/null || true )"
						if [ "$answer" = "$want" ]; then
							job="$( exec 9>&-; job_pid )"
							if [ -n "$job" ] && [ "$( exec 9>&-; port_pid "$p" )" = "$job" ]; then back=1; break; fi
						fi
						sleep 1 9>&-
					done
				fi
				if [ "$back" = 1 ]; then
					echo "$1 — the previous plist and job are back and answering on 127.0.0.1:$p (see $logdir/$label-server.log)" >&2
				else
					echo "$1 — the previous plist is back, but its job does not answer as itself on 127.0.0.1:$p: launchctl bootstrap $domain $plist (see $logdir/$label-server.log)" >&2
				fi
			else
				echo "$1 — the previous plist is back (it was not loaded, so it stays unloaded)" >&2
			fi
		else
			# Do not leave a KeepAlive job, or a plist that loads at login, for a server that cannot start.
			rm -f "$plist"
			echo "$1 — $label was unloaded and its plist removed (see $logdir/$label-server.log)" >&2
		fi
		exit 1
	}
	unload
	load || restore "bootstrap failed: the new $label was not registered"

	# The server takes a few seconds to listen under launchd. Success means THIS install's server
	# answers: the id must match, and the port's listener must be the job launchd started.
	ours() {
		local job
		[ "$( exec 9>&-; curl -fsS -m 3 "http://127.0.0.1:$port/healthz" 2>/dev/null || true )" = "ok $id" ] || return 1
		job="$( exec 9>&-; job_pid )"
		[ -n "$job" ] && [ "$( exec 9>&-; port_pid )" = "$job" ] || return 1
		# the board page in full (curl succeeds) with 200
		local code
		code="$( exec 9>&-; curl -sS -m 5 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/sites/betlab/board/" 2>/dev/null )" || return 1
		[ "$code" = 200 ]
	}
	for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
		ours && break
		sleep 1 9>&-
	done
	ours || restore "the new $label is not the server answering on 127.0.0.1:$port, or its board page /sites/betlab/board/ does not answer 200"
	rm -f "$prev"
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
