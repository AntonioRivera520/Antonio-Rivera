#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
. /etc/os-release
if [ "$ID" != ubuntu ] || [ "$VERSION_CODENAME" != noble ]; then
  echo "This installer targets Ubuntu Server 24.04. For other systems install Docker with Compose and run sudo docker compose up -d --build."
  exit 1
fi
sudo -v
if ! command -v docker >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y ca-certificates curl
  sudo install -m 0755 -d /etc/apt/keyrings
  sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  sudo chmod a+r /etc/apt/keyrings/docker.asc
  sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: noble
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
  sudo apt-get update
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
sudo systemctl enable --now docker
sudo docker compose version
sudo docker compose config --quiet
sudo docker compose up -d --build
for attempt in $(seq 1 45); do
  if sudo docker compose exec -T propdesk node -e "fetch('http://127.0.0.1:8080/health').then(r=>r.json()).then(console.log)" 2>/dev/null; then
    echo "Ready. On Windows, use ssh -N -L 8080:127.0.0.1:8080 $USER@VM_IP and open http://127.0.0.1:8080"
    hostname -I
    exit 0
  fi
  sleep 2
done
sudo docker compose logs --tail=30
exit 1
