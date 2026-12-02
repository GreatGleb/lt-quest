#!/usr/bin/env bash
# Запуск LT Quest: поднимает локальный сервер и открывает игру в браузере.
cd "$(dirname "$0")" && exec python3 server.py "$@"
