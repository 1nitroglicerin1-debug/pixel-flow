export const flags = {
 UNLOCK_ALL_FOR_TESTING: false // Переключить в false перед релизом на Этапе 3
}
export const palette = {
 R:'#e74942', P:'#ef9bd8', Y:'#f3c74e', O:'#ef873e',
 G:'#50ce86', B:'#40ade5', W:'#fffaf0', K:'#515ccd', T:'#b86528'
}
export const slots=4, lapTime=3.45, spacing=.17, cooldown=.4
export const beltLimit=chapter=>chapter<3?3:4
export const chapters=[
 {min:7,max:10,colors:[3,4],lanes:3},
 {min:9,max:12,colors:[4,5],lanes:3},
 {min:10,max:13,colors:[4,5],lanes:4},
 {min:11,max:14,colors:[5,6],lanes:4},
 ...Array.from({length:3},()=>({min:12,max:14,colors:[4,8],lanes:4}))
]
