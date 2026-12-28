# Short names for the stamps that cut their name: a draft for the lead's veto

**Status: draft, 2026-12-01 (T-331). Nothing changed in `content/` or `app/`.**
Method: draft-and-veto (D-064). Strike any line; an unsure one is marked ⚠.

Of the 93 places, 11 print their name cut on the stamp's band ("JARDIM BOTÂNICO DA…"). Two more,
viewpoints, were fixed in code the same day by dropping *Miradouro da* when the name would not fit
(`bandLabel`). These 11 need a shorter name chosen, for the stamp only: the card, the passport's
screen reader labels and every other place keep the full name.

Every proposal below was run through the app's own `labelFitsBand` and fits whole.

| Place (full name) | On the stamp | Why |
|---|---|---|
| Jardim Tropical Monte Palace | MONTE PALACE | What everyone calls it. |
| Forte de São João Baptista | SÃO JOÃO BAPTISTA | ⚠ Drops *Forte*. *FORTE DE SÃO JOÃO* also fits but loses *Baptista*. |
| Teatro Municipal Baltazar Dias | BALTAZAR DIAS | ⚠ Drops *Teatro*. *TEATRO BALTAZAR* fits but cuts the man's name in half. |
| Parque Temático da Madeira | PARQUE TEMÁTICO | The only theme park in the pack. |
| Complexo Balnear do Lido | COMPLEXO DO LIDO | *LIDO* alone fits, but it is one short word under PRAIAS. |
| Piscinas Naturais do Porto Moniz | PISCINAS DO PORTO MONIZ | Drops *Naturais*, keeps where. |
| Ilhéus da Ribeira da Janela | ILHÉUS DA JANELA | ⚠ Not *ILHÉUS DA RIBEIRA*: the viewpoint beside it now reads RIBEIRA DA JANELA, and the two would blur. |
| Grutas e Centro do Vulcanismo | GRUTAS DE SÃO VICENTE | ⚠ The name most people use, not in content today. |
| Jardim Botânico da Madeira | JARDIM BOTÂNICO | The only botanical garden in the pack. |
| Farol da Ponta do Pargo | FAROL PONTA DO PARGO | Keeps the place's real name; *FAROL DO PARGO* is shorter but not what it is called. |
| Teleférico das Achadas da Cruz | ACHADAS DA CRUZ | ⚠ Drops *Teleférico*. *TELEFÉRICO DAS ACHADAS* fits but loses *Cruz*. |

**Once vetoed:** a `bandName` field on these places in `content/pois.json` (validated by
`validate-content.mjs`), read by `bandLabel` before its own rules; then the stamps are looked at.
