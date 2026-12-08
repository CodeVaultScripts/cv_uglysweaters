# cv_uglysweaters

Requires: ox_lib, oxmysql

Made on Qbox with ox_inventory and illenium-appearance.

Bridged:
- Framework: Qbox, QBCore, ESX
- Inventory: ox_inventory, qs-inventory, codem-inventory, tgiann-inventory, qb-inventory (ps / lj too). ESX needs one of these, the default ESX inventory can't keep a design on an item
- Clothing: illenium-appearance, qs-appearance, crm-appearance, qb-clothing, esx_skin, fivem-appearance
- Target: ox_target, qb-target, qtarget, or none (press E)

Everything is picked up on its own and the console prints what it found. If something isn't found you get a red message telling you what to set in `Config.Bridge`. Running something else? Set it to `'custom'` and fill in `bridge/custom.lua`, there's an example at the top.

The clothing bridge is only used when a sweater comes off, to load the player's saved outfit back. If another script changes the player's top while they're wearing one (clothing store, outfit menu, /reloadskin) the sweater counts as taken off.

Uses the vanilla Green Ugly Sweater, so there's nothing to stream.

## Install

1. Drop `cv_uglysweaters` in your resources and `ensure cv_uglysweaters` after your framework, inventory and target
2. Add the items (below)
3. Put the pngs from `install/` in your inventory's image folder
4. The table is created on first start. `install/cv_uglysweaters.sql` if you'd rather run it yourself

## Items

ox_inventory, `ox_inventory/data/items.lua`:

```lua
['cv_blank_sweater'] = {
    label = 'Blank Sweater',
    weight = 400,
    stack = true,
    close = true,
    description = 'Plain knit. Design it yourself.',
    client = { export = 'cv_uglysweaters.useBlank' },
},
['cv_uglysweater'] = {
    label = 'Ugly Sweater',
    weight = 400,
    stack = false,
    close = true,
    client = { export = 'cv_uglysweaters.useSweater' },
},
```

qb-inventory, `qb-core/shared/items.lua`:

```lua
cv_blank_sweater = { name = 'cv_blank_sweater', label = 'Blank Sweater', weight = 400, type = 'item', image = 'cv_blank_sweater.png', unique = false, useable = true, shouldClose = true, description = 'Plain knit. Design it yourself.' },
cv_uglysweater   = { name = 'cv_uglysweater', label = 'Ugly Sweater', weight = 400, type = 'item', image = 'cv_uglysweater.png', unique = true, useable = true, shouldClose = true, description = '' },
```

ox shows each sweater's own picture. Stock qb-inventory (and qb based ones) show `cv_uglysweater.png` for all of them. If you want the design picture on qb, find where your inventory sets the item image (`images/${item.image}`) and use `item.info.imageurl` when it's there.

## How it works

The stand is up in Legion Square from Dec 1 to Jan 6 (`Config.Shop`). Players buy blank sweaters there, use one to open the editor, design it and knit it. My Designs keeps everything they've made and lets them knit copies onto more blanks to hand out. Using a sweater puts it on, using it again takes it off.

When the stand closes for the year, sweaters people already have keep working.

## Admin

- `/sweaterinfo` design id, name and maker for the closest person wearing one
- `/sweaterban <id>` pulls a design, everyone wearing it changes back and it can't be worn or copied
- `/sweaterunban <id>`

`Config.Webhook` posts new designs to Discord.

## Slots

Every design being worn at the same time needs its own texture variation on the sweater. The vanilla one has 10, two are kept back, so 8 different designs per gender can be out at once (people in the same design share one). If that's not enough for your server see `install/STREAMING.md`.

## Support

CodeVault discord: https://discord.gg/yXC4E3wVCW
