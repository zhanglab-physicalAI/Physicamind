#!/bin/bash
# Turns a new Ubuntu 24.04 server into the Physicamind web server. Safe to run again.
# On Lightsail, paste this line under "Add launch script" when you create the instance:
#
#   curl -fsSL https://raw.githubusercontent.com/zhanglab-physicalAI/Physicamind/main/server/setup.sh -o /root/setup.sh && bash /root/setup.sh
#
# Its output is in /var/log/cloud-init-output.log on the server.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

# A new server is often busy with its own updates at first, so try for up to 10 minutes.
retry() {
  for _ in {1..60}; do "$@" && return; sleep 10; done
  echo "Gave up: $*" >&2
  return 1
}

# Security updates install themselves, Caddy's included. If one needs a restart, it happens at 09:00 UTC.
cat > /etc/apt/apt.conf.d/52physicamind <<'CONF'
Unattended-Upgrade::Origins-Pattern { "site=dl.cloudsmith.io"; };
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "09:00";
Dpkg::Options { "--force-confdef"; "--force-confold"; };
CONF

# Caddy, the web server, from its official package source (https://caddyserver.com/docs/install).
retry apt-get update
retry apt-get install -y curl gnupg ca-certificates unattended-upgrades
curl -1sLf --retry 5 https://dl.cloudsmith.io/public/caddy/stable/gpg.key |
  gpg --batch --yes --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf --retry 5 https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt -o /etc/apt/sources.list.d/caddy-stable.list
chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
retry apt-get update
retry apt-get install -y caddy

# Fetches the newest site and switches to it. If anything is wrong with it, the current site stays.
cat > /usr/local/bin/update-site <<'SCRIPT'
#!/bin/bash
set -euo pipefail
package=${PACKAGE_URL:-https://github.com/zhanglab-physicalAI/Physicamind/releases/download/site/site.tar.gz}
home=/srv/physicamind
mkdir -p "$home"
cd "$home"

new=$(mktemp -d "$home/release.XXXXXX")
trap 'rm -rf "$new"' EXIT
touch etag
curl -fsSL --retry 3 --etag-compare etag --etag-save "$new/etag" -o "$new/site.tar.gz" "$package"
[ -s "$new/site.tar.gz" ] || exit 0 # nothing new

tar -xzf "$new/site.tar.gz" -C "$new" --no-same-owner
rm "$new/site.tar.gz"
mv "$new/etag" etag # a faulty package is not downloaded again; the next push replaces it
test -s "$new/site/index.html"
caddy validate --config "$new/Caddyfile" --adapter caddyfile
chmod -R a+rX "$new"

old=$(readlink current || true)
ln -sfn "$new" next
mv -T next current
trap - EXIT
if ! cmp -s "$new/Caddyfile" /etc/caddy/Caddyfile; then
  install -m 644 "$new/Caddyfile" /etc/caddy/Caddyfile
  systemctl reload-or-restart caddy
fi
# Keep the previous version, remove older ones.
find "$home" -maxdepth 1 -name 'release.*' ! -path "$new" ! -path "${old:-none}" -exec rm -rf {} +
echo "The site is updated."
SCRIPT
chmod 755 /usr/local/bin/update-site

cat > /etc/systemd/system/update-site.service <<'UNIT'
[Unit]
Description=Fetch the newest Physicamind site
Wants=network-online.target
After=network-online.target caddy.service

[Service]
Type=oneshot
Environment=HOME=/root
ExecStart=/usr/local/bin/update-site
UNIT
cat > /etc/systemd/system/update-site.timer <<'UNIT'
[Unit]
Description=Look for a new Physicamind site every 2 minutes

[Timer]
OnBootSec=30s
OnUnitInactiveSec=2min

[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now caddy update-site.timer
systemctl start update-site.service
echo "Done. The site is on this server's IP address."
