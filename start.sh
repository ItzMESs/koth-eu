#!/bin/bash
# MN KOTH start script for Linux (not needed if you use txAdmin).
# After every match the server closes itself to load the next map;
# this loop starts it again. Run it from the folder with server.cfg.

# Path to the FXServer run.sh (change this to your own folder)
FXSERVER="${FXSERVER:-$HOME/fxserver/run.sh}"

while true; do
    bash "$FXSERVER" +set onesync on +exec server.cfg
    echo "Server stopped. Restarting in 5 seconds (Ctrl+C to stop)..."
    sleep 5
done
