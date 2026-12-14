// Static guide content. Plain HTML, written here, never user input.
export const GUIDES = [
  {
    id: "retro",
    title: "Retro games: first steps",
    sections: [
      ["Pick a lane first", `<p>Don't try to collect everything. Pick one or two consoles you actually want to play, buy a working console and five games you loved. Complete-in-box and sealed can come later once you know what fakes and fair prices look like.</p>`],
      ["The words you'll see", `<dl>
        <dt>Loose</dt><dd>Just the cartridge or disc. Cheapest, and fine for playing.</dd>
        <dt>CIB</dt><dd>Complete in box. Game, box or case, and manual. Often 2 to 4 times the loose price on older carts.</dd>
        <dt>Sealed / New</dt><dd>Still in the factory wrap. Easy to fake with a reseal, so be careful.</dd>
        <dt>Repro</dt><dd>A reproduction. Fine to play, worth very little, and often sold as real.</dd>
        <dt>PAL / NTSC-U / NTSC-J</dt><dd>Europe and Australia, North America, Japan. Most consoles are region locked.</dd>
      </dl>`],
      ["PAL or NTSC?", `<p>If you're in the UK or Europe, buy PAL to start. It just works on your console and your TV. A lot of PAL games from the 16-bit era run about 17% slower at 50Hz, which is why collectors chase Japanese and US versions later. Japanese games are often much cheaper, but you'll need a Japanese console or a mod.</p>`],
      ["Checking a game before you buy", `<ul>
        <li>Look at the contacts. Dirty pins cause most "it doesn't work" problems and clean up with isopropyl alcohol.</li>
        <li>Pokemon Red, Blue and Yellow use a save battery. Gold, Silver and Crystal also run a clock off it. Ask if the battery's been replaced and whether it saves.</li>
        <li>Repros are common for Pokemon, Earthbound and anything expensive. Check the label sheen, the screws, and if you can, the board inside for a Nintendo logo.</li>
      </ul>`],
      ["Checking a console", `<p>Power on, picture, every controller port, and for disc systems, does it load a game. Then the known faults: capacitors in the Game Gear, the clock capacitor in the original Xbox, lasers in the PS1, yellowing on SNES plastic. The console pages in the Consoles tab list what to look for on each one.</p>`],
      ["How CeX pricing works", `<p>Every CeX item has three prices. What CeX sells it for, what they'll pay you in cash, and what they'll pay in voucher (always more than cash). Prices move every week or so with stock, and each condition grade has its own price. CeX is rarely the cheapest place to buy, but you get a warranty and no fakes. It's a solid price floor when you sell.</p>
        <p>In this app, scan a barcode, open CeX, then type the three numbers in. Every time you log them they become a point on that item's price chart.</p>`],
      ["Where real prices come from", `<p><strong>eBay sold listings</strong> show what people actually paid. Asking prices mean nothing. <strong>PriceCharting</strong> tracks loose, CIB and new prices over time, mostly from US sales, with a separate PAL section. <strong>CeX</strong> gives you a consistent shop price and trade-in floor. Check at least two before you pay more than pocket money for anything.</p>`],
      ["Buying, selling, and the ledger", `<p>Log what you paid the moment you buy. When you sell, mark the item sold with the price and the fees. eBay takes roughly 13% including payment fees in the UK, plus your postage. The Home tab then shows real profit, not what you think you made.</p>`],
    ],
  },
  {
    id: "pokemon",
    title: "Pokemon cards: beginner guide",
    sections: [
      ["Decide what you're collecting", `<p>Pick one of these and ignore the rest for a few months.</p>
        <ul>
          <li><strong>One Pokemon.</strong> Every card of your favourite. Fun, and it stops you buying everything.</li>
          <li><strong>One set.</strong> A "master set" means every card including reverse holos. A normal set is one of each number.</li>
          <li><strong>Vintage.</strong> Wizards of the Coast era, 1999 to 2003. Base Set, Jungle, Fossil, Neo. Expensive and full of fakes, so go slow.</li>
          <li><strong>Sealed.</strong> Booster boxes and Elite Trainer Boxes bought to keep. Only works if you buy at retail price.</li>
        </ul>`],
      ["Reading a card", `<p>Bottom of the card: the set symbol and a number like <code>123/191</code>. The 191 is the main set size. A number higher than that, like <code>238/191</code>, is a secret rare. The small letter in a box (G, H, I...) is the regulation mark for the competitive game.</p>
        <p>The rarity symbol sits next to the number. Circle is common, diamond is uncommon, star is rare. In Scarlet & Violet sets, one gold star is an Illustration Rare, two gold stars a Special Illustration Rare, three gold stars a Hyper Rare. Those are the "chase" cards.</p>`],
      ["Variants matter for price", `<dl>
        <dt>Normal</dt><dd>No shine.</dd>
        <dt>Holo</dt><dd>The artwork box shines.</dd>
        <dt>Reverse holo</dt><dd>Everything except the artwork shines. Same card number, different price.</dd>
        <dt>1st Edition</dt><dd>WOTC era cards with a small "Edition 1" stamp. Worth much more.</dd>
        <dt>Shadowless</dt><dd>Early Base Set prints with no shadow on the right of the art box.</dd>
      </dl>`],
      ["Condition", `<p>Shops and Cardmarket use Mint, Near Mint (NM), Lightly Played (LP), Moderately Played (MP), Heavily Played (HP) and Damaged. Check the back first. White specks on the blue border edges and corners drop a card out of Near Mint fast. Then scratches on the holo and how centred the border is.</p>`],
      ["Grading", `<p>Grading companies (PSA, CGC, Beckett, and ACE in the UK) seal a card in a plastic slab with a 1 to 10 score. A PSA 10 can be worth many times the raw card. But grading costs money and postage, and most cards come back a 8 or 9. Only grade when the price gap between a raw copy and a 10 clearly covers the fee and the risk of getting a 9. Check the population report to see how many 10s exist.</p>`],
      ["Spotting fakes", `<ul>
        <li>Wrong font, wrong energy symbols, spelling mistakes in attacks.</li>
        <li>Card feels thin, too glossy, or too flimsy next to a real common.</li>
        <li>Holo pattern looks flat or covers the whole card when it shouldn't.</li>
        <li>Price way below what sold listings show. That's the biggest tell.</li>
        <li>Sealed boxes can be resealed with searched packs taken out. Buy sealed from proper shops.</li>
      </ul>`],
      ["Storing them", `<p>Every card worth more than a few pounds goes in a penny sleeve, then a toploader. For binders, use side-loading pocket binders with a zip, not ring binders, because rings dent the cards nearest them. Keep everything out of sunlight and damp.</p>`],
      ["Spending sensibly", `<ul>
        <li>Packs are entertainment. On average you get back less than you paid. If you want a specific card, buy the single.</li>
        <li>Never pay over retail for new sealed product at launch. It almost always dips after.</li>
        <li>Look at sold prices, not listed ones. Cardmarket in the UK and EU, TCGplayer in the US, eBay sold everywhere.</li>
        <li>Japanese cards are a separate market with different sets, often cheaper and with better print quality.</li>
        <li>Set a monthly budget and log every purchase here. The Home tab will tell you the truth.</li>
      </ul>`],
      ["Jargon", `<dl>
        <dt>ETB</dt><dd>Elite Trainer Box. Packs plus sleeves, dice and a storage box.</dd>
        <dt>Raw</dt><dd>Ungraded card.</dd>
        <dt>Slab</dt><dd>Graded card in its case.</dd>
        <dt>IR / SIR</dt><dd>Illustration Rare / Special Illustration Rare.</dd>
        <dt>Pull rate</dt><dd>How often a rarity shows up in packs.</dd>
        <dt>Chase card</dt><dd>The most wanted card in a set.</dd>
      </dl>`],
      ["Tracking them in this app", `<ol>
        <li>Go to Cards and search by name, or browse a set.</li>
        <li>Tap a card, pick the variant you have (normal, holo, reverse), the condition and what you paid.</li>
        <li>It's saved with its live Cardmarket and TCGplayer price. Hit "Refresh card prices" now and then and each refresh adds a point to the chart.</li>
        <li>Sealed product: add it as an item with type Sealed and log prices by hand from eBay sold or Cardmarket.</li>
      </ol>`],
    ],
  },
];
