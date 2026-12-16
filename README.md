# My Day Sky

**Use it or install it: https://nida-kashif.github.io/my-day-sky/**

The next prayer, the weather, steps and today's tasks on one screen. Free, with no account.

- **Android:** open the link in Chrome and tap **Install the app**, or use the menu and **Add to Home screen**.
- **iPhone or iPad:** open the link in Safari, tap **Share**, then **Add to Home Screen**.

Choose your own city, prayer calculation method, Asr time, color and units. Steps are typed in by hand. Tasks and steps stay on the device. Weather comes from [Open-Meteo](https://open-meteo.com) and needs internet. Prayer times are calculated and can differ from a local mosque by a few minutes.

The sky moves with the weather: rain, snow, clouds, fog, or stars on a clear night. Motion is off for anyone who has "reduce motion" turned on.

The web app's files are in `docs/`.

## The original Claude widget

The web app grew out of an Android Home Screen widget for the Claude app, which shows the next prayer, the weather, steps and today's tasks in one place.

### What it shows

- **Next prayer** with a countdown. Times are worked out on the phone (University of Islamic Sciences, Karachi method, Hanafi Asr).
- **Weather** for Islamabad, from [Open-Meteo](https://open-meteo.com). The curved band is today's temperature, hour by hour, and its dots are the five prayers.
- **Steps**, typed in or added 500 at a time, with a goal of 8,000.
- **Tasks** you can add, tick off and remove.
- **Seven color modes**: Sky blue, Green, Rose, Purple, Night, Glass and Blend.

### Files

| File | What it is |
| --- | --- |
| `widget.js` | The widget's code |
| `widget.json` | Its name, settings and allowed hosts |
| `preview.json` | Generated preview data; not edited by hand |

### Running it

The widget runs inside the Claude app for Android. It is not a standalone app, so use the link above to install My Day Sky.

To use another city, change `LAT`, `LNG`, `PLACE` and `ZONE` at the top of `widget.js`. The code also assumes a fixed UTC+5 offset, so a city in another time zone needs that changed too.
