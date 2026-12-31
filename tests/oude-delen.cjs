/* Delen die nog op de oude app draaien (?oud). OUD: ze gaan over iets dat de nieuwe app niet heeft (de oude sync, Opslaan met een vraag, het
   aparte archief) en gaan mee weg met de oude app; het bewerkscherm van de nieuwe app staat in 5zH2 en 5zH7.
   SYNC: de delen van dom-sync.cjs kiezen hun app zelf, de oude, of met een adres de nieuwe. */
const OUD = `
5k 5w 5x 5z11 5z13 5z21 5z62 5z69 5z87 5z9 5z90 5z93 5z94 5z95 5za4 5za5 5za6 5za8 5zac 5zan
5zba 5zbt 5zby 5zbz 5zce 5zct 5zd1 5zdt 5zdy bestand:
`, SYNC = `
5z 5z1d 5z2 5z3 5z4 5z8 5z10 5z12 5z14 5z15 5z16 5z19 5z20 5z20b 5z22 5z23 5p 5v 5zb5 5z31
5z74 5z76 5z66 5z67 5z59 5z80 5za1 5za7 5za9 5zaa 5zc4 5zao 5zb4 5zgp 5zb9 5zbb 5zbu 5zbv 5zbm 5zbq
5zc9 5zca 5zcb 5zcc 5zcd 5zcg 5zch 5zci 5zck 5zcp 5zcj 5zcx 5ze4 5zen 5zep 5zeq 5zer 5zev 5zfj 5zew
5zey 5zgm 5zgo 5zgq 5zgr 5zgt 5zgu 5zgv 5zgw 5zgx 5zgy 5zgz 5zh1 5zh3 5zi1 5zh9 5zh8 5zh7 5zh6 5zh5
5zh4 5zh2 5zgs 5zgn
`;
module.exports = (OUD + SYNC).trim().split(/\s+/);
