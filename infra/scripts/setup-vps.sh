#!/bin/bash
set -e

echo "=== MIRROR VPS Setup ==="

apt-get update && apt-get upgrade -y

curl -fsSL https://get.docker.com | sh
systemctl enable docker
systemctl start docker

apt-get install -y docker-compose-plugin awscli

useradd -m -s /bin/bash mirror
usermod -aG docker mirror

mkdir -p /opt/mirror
chown mirror:mirror /opt/mirror

ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

apt-get install -y fail2ban
systemctl enable fail2ban

fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

echo "0 3 * * * mirror /opt/mirror/infra/scripts/backup.sh >> /var/log/mirror-backup.log 2>&1" >> /etc/crontab
echo "0 */12 * * * mirror /opt/mirror/infra/certbot/renew.sh >> /var/log/mirror-certbot.log 2>&1" >> /etc/crontab

echo "=== Setup complete. Configura SSH key e procedi con deploy.sh ==="
