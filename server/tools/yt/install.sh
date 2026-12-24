#!/bin/bash
# «🎬 Видео → уроки» on this laptop: copies the program to ~/.local/share/ltq-yt/app (so git branches do not matter), asks for the key from the
# site and starts the once-a-minute timer. Again = update.   Off: systemctl --user disable --now ltq-yt.timer   Log: journalctl --user -u ltq-yt
set -e
H=~/.local/share/ltq-yt; U=~/.config/systemd/user; cd "$(dirname "$0")"
mkdir -p "$H/app" "$U"; cp worker.py fetch.py hear.py times.py ask.py "$H/app/"
[ -f "$H/config.json" ] && [ "$1" != "--key" ] || python3 "$H/app/worker.py" --set-key
cat > "$U/ltq-yt.service" <<S
[Unit]
Description=LT Quest: videos to lessons
[Service]
Type=oneshot
ExecStart=/usr/bin/python3 $H/app/worker.py
Environment=PATH=$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin
Nice=10
MemoryMax=4600M
MemorySwapMax=0
OOMPolicy=continue
S
cat > "$U/ltq-yt.timer" <<S
[Unit]
Description=LT Quest: ask the site for a video once a minute
[Timer]
OnActiveSec=5
OnUnitInactiveSec=60
AccuracySec=15
[Install]
WantedBy=timers.target
S
systemctl --user daemon-reload; systemctl --user enable --now ltq-yt.timer; echo "✅ Ноутбук раз в минуту спрашивает сайт. Журнал: journalctl --user -u ltq-yt -f"
