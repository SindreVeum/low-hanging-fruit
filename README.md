# Low Hanging Fruit

A New Year's Eve tournament for the living room. The TV runs the game, phones are the controllers. Adults only.

- TV: open `tv.html` on a laptop wired to the TV, click once, let people scan the code.
- Phones: scan, pick a fruit, play. Nothing to install.

Everyone plays a mini game, the two cheapest fruit fight a best-of-three duel, the loser goes in the blender. Repeat until one is left.
The first duel of the night starts with a lesson, and anyone new to duelling gets a warm-up where hits do not count.
Everyone else bets on the duel. In groups of six or more, when three fruit are left, the blended player with the most right bets comes back, once. At midnight the game stops for the countdown.

## Host controls

Open `control.html` on another computer and type the room number from the TV. The first computer to connect gets control and everyone else is locked out,
so do it before the guests arrive. While it is connected, players cannot start the night from their phone.

- **Now:** start, pause (P), skip a screen (N), end a game early, restart it, cancel it without points, pick a duel's winner, undo the last result.
- **Mini games:** choose what comes next or switch right away, and change how many games come before each duel.
- **Players:** correct a score, let a bot play for a dead phone, knock out, bring back, remove.
- **TV and the night:** mute, lower picture quality for a slow TV, reload the TV page, jump to the final, end the night.

A night started from here has no sound until somebody presses OK on the TV remote once. Browsers insist on it.
If a game crashes, the TV drops it by itself after a few seconds.
To clear a host computer that is not yours, click its label at the bottom right of the TV lobby.
Commands go through Realtime Database (`rooms/<code>/ctl`), the state shown on the page comes back in `rooms/<code>/adm`.

## Keys on the TV

| Key | Does |
| --- | --- |
| Space | start, skip an intro, carry on |
| L | length: how many mini games before every duel. Quick is 1, normal at least 2, long at least 3 |
| B | add a bot (click a player in the lobby to remove them) |
| P / M / F | pause, mute, full screen |

If the TV page is refreshed it picks the tournament up again, and phones reconnect by themselves.

## iPhones

Pop Your Cork uses the motion sensor. Safari asks for it when you tap "Hop on the shelf", so say yes. The lobby has a shake test.
If somebody said no, the game gives them a tap button instead. To be asked again: close Safari completely and scan the code again.

## How it stays in sync

The TV is the only source of truth. Phones send input over WebRTC data channels directly to the TV and render whatever screen the TV asks for.
Presses are stamped in TV time, so timing games judge when you pressed and not when it arrived. Firebase Realtime Database does room codes,
signalling, past winners, and carries the input itself when a direct connection is not possible.

**If it feels laggy:** turn off any VPN on the TV computer, put phones on the same wifi, and use an HDMI cable instead of casting. The lobby shows each player's ping.

## Development

Plain ES modules, no build step. Serve the folder with any static server.
`tv.html?offline&auto&bots=8` plays with bots, `&game=clap` repeats one game (`pull clap size off cork town shame likely cop`), `&speed=6` fast-forwards, `&midnight=20` rehearses the countdown.
Deploy database rules with `firebase deploy --only database,auth`.
