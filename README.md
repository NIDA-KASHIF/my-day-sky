# My Day Sky

An Android Home Screen widget for the Claude app. It shows the next prayer, the weather, steps and today's tasks in one place.

## What it shows

- **Next prayer** with a countdown. Times are worked out on the phone (University of Islamic Sciences, Karachi method, Hanafi Asr).
- **Weather** for Islamabad, from [Open-Meteo](https://open-meteo.com). The curved band is today's temperature, hour by hour, and its dots are the five prayers.
- **Steps**, typed in or added 500 at a time, with a goal of 8,000.
- **Tasks** you can add, tick off and remove.
- **Seven color modes**: Sky blue, Green, Rose, Purple, Night, Glass and Blend.

## Files

| File | What it is |
| --- | --- |
| `widget.js` | The widget's code |
| `widget.json` | Its name, settings and allowed hosts |
| `preview.json` | Generated preview data; not edited by hand |

## Running it

The widget runs inside the Claude app for Android. It is not a standalone app and does not build to an APK.

To use another city, change `LAT`, `LNG`, `PLACE` and `ZONE` at the top of `widget.js`. The code also assumes a fixed UTC+5 offset, so a city in another time zone needs that changed too.
