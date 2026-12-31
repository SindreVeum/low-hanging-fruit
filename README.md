# Low Hanging Fruit

A New Year's Eve tournament for the living room. The TV runs the game, phones are the controllers. Adults only.

- TV: open `tv.html` on a laptop wired to the TV, click once, let people scan the code.
- Phones: scan, pick a fruit, play. Nothing to install.

Everyone plays a mini game, the two cheapest fruit fight a duel, the loser goes in the blender. Repeat until one is left.
Blended players bet on duels and throw things. The best gambler gets one way back in. At midnight the game stops for the countdown.

## Keys on the TV

| Key | Does |
| --- | --- |
| Space | start, skip an intro, carry on |
| L | length: quick, normal, long |
| B | add a bot (click a player in the lobby to remove them) |
| P / M / F | pause, mute, full screen |

If the TV page is refreshed it picks the tournament up again, and phones reconnect by themselves.

## How it stays in sync

The TV is the only source of truth. Phones send input over WebRTC data channels directly to the TV and render whatever screen the TV asks for.
Presses are stamped in TV time, so timing games judge when you pressed and not when it arrived. Firebase Realtime Database does room codes,
signalling, past winners, and carries the input itself when a direct connection is not possible.

**If it feels laggy:** turn off any VPN on the TV computer, put phones on the same wifi, and use an HDMI cable instead of casting. The lobby shows each player's ping.

## Development

Plain ES modules, no build step. Serve the folder with any static server.
`tv.html?offline&auto&bots=8` plays with bots, `&game=clap` repeats one game (`pull clap size off cork town shame likely cop`), `&speed=6` fast-forwards, `&midnight=20` rehearses the countdown.
Deploy database rules with `firebase deploy --only database,auth`.
