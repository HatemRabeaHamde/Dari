#!/usr/bin/env bash
# One-time hardening for a fresh Ubuntu 22.04/24.04 VPS. Run as root: bash setup-vps.sh <deploy-user> "<ssh-public-key>"
set -euo pipefail
USER_NAME=${1:?deploy user}; PUBKEY=${2:?ssh public key}

apt-get update && apt-get -y upgrade
apt-get -y install ufw fail2ban unattended-upgrades ca-certificates curl rclone age

# deploy user with key-only SSH
id "$USER_NAME" &>/dev/null || adduser --disabled-password --gecos "" "$USER_NAME"
install -d -m 700 -o "$USER_NAME" -g "$USER_NAME" /home/$USER_NAME/.ssh
echo "$PUBKEY" > /home/$USER_NAME/.ssh/authorized_keys
chown "$USER_NAME:$USER_NAME" /home/$USER_NAME/.ssh/authorized_keys; chmod 600 /home/$USER_NAME/.ssh/authorized_keys
sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/; s/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
# keep root session open; reload after you verify the new user can log in:  systemctl reload ssh

# firewall
ufw default deny incoming; ufw default allow outgoing
ufw allow 22/tcp; ufw allow 80/tcp; ufw allow 443/tcp
ufw --force enable
systemctl enable --now fail2ban unattended-upgrades

# 2 GB swap
if ! swapon --show | grep -q swapfile; then
  fallocate -l 2G /swapfile; chmod 600 /swapfile; mkswap /swapfile; swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# Docker from Docker's signed apt repository (no downloaded script piped into a shell)
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
usermod -aG docker "$USER_NAME"
install -d -o "$USER_NAME" -g "$USER_NAME" /opt/dari
echo "Done. Test: ssh $USER_NAME@<ip>, then: systemctl reload ssh"
