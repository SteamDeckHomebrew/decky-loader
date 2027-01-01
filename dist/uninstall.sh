#!/bin/sh

[ "$UID" -eq 0 ] || exec sudo "$0" "$@"

echo "Uninstalling Steam Deck Plugin Loader..."

USER_DIR="$(getent passwd $SUDO_USER | cut -d: -f6)"
HOMEBREW_FOLDER="${USER_DIR}/homebrew"

# Disable and remove services
if [ -d /run/systemd/system ]; then
  sudo systemctl disable --now plugin_loader.service > /dev/null 2>&1 || true
  sudo rm -f "${USER_DIR}/.config/systemd/user/plugin_loader.service"
  sudo rm -f "/etc/systemd/system/plugin_loader.service"
  sudo systemctl daemon-reload > /dev/null 2>&1 || true
elif [ -d /run/openrc ] || PATH="$PATH:/sbin:/usr/sbin" command -v rc-service >/dev/null 2>&1; then
  sudo rc-service plugin_loader stop > /dev/null 2>&1 || true
  sudo rc-update -a del plugin_loader > /dev/null 2>&1 || true
  sudo rm -f "/etc/init.d/plugin_loader"
  sudo rm -f "${USER_DIR}/.config/rc/init.d/plugin_loader"
fi

# Remove temporary folder if it exists from the install process
rm -rf "/tmp/plugin_loader"

# Cleanup services folder
sudo rm -f "${HOMEBREW_FOLDER}/services/PluginLoader"

