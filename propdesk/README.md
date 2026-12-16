# Propdesk NFL • Self-hosted edition

This standalone dark dashboard is for the 2026 NFL regular season. No paid API, sportsbook login or cloud account is required. The hosted website and this installation have separate data.

## 1. Create the VM

Download the [Ubuntu Server 24.04 LTS amd64 ISO](https://releases.ubuntu.com/24.04/). In Proxmox open the node's ISO storage, choose ISO Images, upload, then Create VM. Name it propdesk, mount the ISO, and allocate 2 cores, 4096 MiB of RAM, a new 30 GiB virtual disk and a VirtIO NIC on your LAN bridge (often vmbr0). Enable Start at boot. Use the VM console for installation.

Use DHCP on your home network. Choose the new virtual disk only. Create a regular administrator account, select Install OpenSSH server, finish and reboot from the disk. In the VM run `hostname -I` for its LAN address. Reserve the address in your router if convenient. Keep SSH and the dashboard off the public internet.

## 2. Install

From Windows PowerShell replace USER and VM_IP with the actual Linux username and VM LAN address. Verify the SSH host fingerprint against the VM console with `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.

```powershell
ssh USER@VM_IP
```

Inside the fresh Ubuntu VM:

```bash
sudo apt update
sudo apt install -y git
git clone https://github.com/AntonioRivera520/Antonio-Rivera.git
cd Antonio-Rivera/propdesk
bash setup.sh
```

Alternatively copy the supplied archive from Windows with `scp .\propdesk-ubuntu.tar.gz USER@VM_IP:~/`. Then run `mkdir -p ~/propdesk && tar -xzf ~/propdesk-ubuntu.tar.gz -C ~/propdesk && cd ~/propdesk && bash setup.sh` in the VM.

The script uses the [official Docker Ubuntu repository](https://docs.docker.com/engine/install/ubuntu/) on a fresh Ubuntu 24.04 VM. It installs Docker and Compose if Docker is missing, enables Docker at boot, builds and tests the app and starts the service. With an existing Docker installation ensure the Compose plugin is available. No need to run the installer as root. It requests sudo when needed.

## 3. Open the site

Run in a second Windows PowerShell window. Keep it open while browsing. The server keeps collecting data when you close the tunnel.

```powershell
ssh -N -L 8080:127.0.0.1:8080 USER@VM_IP
```

Visit [Propdesk](http://127.0.0.1:8080/) and [sync health](http://127.0.0.1:8080/health). A quiet SSH window is expected. If the local port is occupied use 8081 for the first 8080 and open port 8081. Do not forward ports or change the Docker binding to a public interface. There is no application login.

## Data and limitations

- ESPN schedules and final player and team box scores are stored in the Docker volume propdesk-nfl-data. An hourly sync looks for new finals. Previously cached finals are rechecked after 24 hours. The dashboard can use cached data during feed failures. Check Coverage and /health for gaps.
- BettingPros public first-page NFL consensus data is checked every 15 minutes and when stale on request. Only supported markets are parsed. Timestamps identify page snapshots. A snapshot can be partial or unavailable and its prices may differ from the book. Manual prices last 30 minutes and override the matching consensus side. Saved manual lines, notes, slips and imported backtests stay in that browser. The public page can change or restrict access.
- The history table stores compressed JSON snapshots of parsed lines keyed by timestamp, starting at installation. It does not reconstruct historical closing prices. The historical backtest UI uses imported CSV. Replay is hypothetical. Missing observations can bias results.
- Suggestions apply the market and volume floors and reject unpriced or worse than −350. Verify lines and injuries independently. No automatic betting. Weather requests go from the browser to Open-Meteo.
- The server is fixed to the 2026 regular season. Plan a season configuration update before 2027.

## Maintenance

From the directory with compose.yaml, use `sudo docker compose ps`, `sudo docker compose logs --tail=50`, or `sudo docker compose restart`. For Git updates use `git pull --ff-only && sudo docker compose up -d --build`. Do not use down -v. The volume survives ordinary rebuilds and restarts.

Create a consistent backup while the app is running:

```bash
sudo docker compose exec -T propdesk node -e "const db=new (require('node:sqlite').DatabaseSync)('/data/propdesk.sqlite');db.exec(\"VACUUM INTO '/data/copy.sqlite'\");db.close()"
sudo docker compose cp propdesk:/data/copy.sqlite "./propdesk-$(date +%F-%H%M%S).sqlite"
sudo docker compose exec -T propdesk node -e "require('node:fs').unlinkSync('/data/copy.sqlite')"
```

Copy the backup off the VM. Schedule Proxmox backups as well. Database size grows over time. Check available space with `df -h`. If the dashboard is empty, check the VM clock, connectivity, /health, coverage and the Research only view before assuming a data loss.
