export const flags = {
 UNLOCK_ALL_FOR_TESTING: true // Переключить в false перед релизом на Этапе 3
}
export const palette = {
 R:'#ff3959', P:'#ff84c3', Y:'#ffcf28', O:'#ff842e',
 G:'#44e47c', B:'#29baff', W:'#f2faff', K:'#464178'
}
export const slots=4, lapTime=3.45, spacing=.17, cooldown=.4
export const beltLimit=chapter=>chapter<2?3:4
export const chapters=[
 {min:7,max:10,colors:[3,4],lanes:3},
 {min:9,max:12,colors:[4,5],lanes:3},
 {min:10,max:13,colors:[4,5],lanes:4},
 {min:11,max:14,colors:[5,6],lanes:4}
]