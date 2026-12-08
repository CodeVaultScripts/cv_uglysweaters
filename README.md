# cv_uglysweaters

An ugly Christmas sweater workshop for FiveM, by CodeVault.

Players buy blank sweaters at a pop-up stand in Legion Square, paint their own design and watch it update live on their character, then knit it into an item. Every design gets its own picture in the inventory. Knit copies from My Designs and hand them out to your crew.

![Workshop](preview_workshop.jpg)

## Features

- Live preview on the player's own ped while painting, on the vanilla Green Ugly Sweater (nothing to stream)
- Front, back and both sleeves on their own tabs, with Link to keep front/back and the sleeves in sync
- Brush, string lights, stamps, knit bands, text, fill, picker, mirror, undo/redo
- Full colour stamps (gingerbread, wreath, stocking, santa hat, baubles and more) and fair-isle / candy / zigzag / tree bands
- Knitted sweaters are real items with a custom icon and "Knitted by" tag
- My Designs: knit copies onto more blanks, start a new design from an old one, archive
- Seasonal stand (Dec 1 to Jan 6 by default) with ped, props and blip
- Admin commands to look up, pull or restore a design, and a Discord webhook for new designs

![Knitted](preview_knitted.jpg)

![Inventory](preview_inventory.jpg)

## Works with

- Framework: Qbox, QBCore, ESX
- Inventory: ox_inventory, qs-inventory, codem-inventory, tgiann-inventory, qb-inventory (ps / lj)
- Clothing: illenium-appearance, qs-appearance, crm-appearance, qb-clothing, esx_skin, fivem-appearance
- Target: ox_target, qb-target, qtarget, or press E
- Anything else through `bridge/custom.lua`

Made on Qbox with ox_inventory and illenium-appearance. Requires ox_lib and oxmysql.

## Support

CodeVault Discord: https://discord.gg/yXC4E3wVCW
