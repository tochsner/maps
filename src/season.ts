const MONTH = new Date().getMonth()
const DAY = new Date().getDate()

export const IS_WINTER = [11, 0, 1].includes(MONTH)

/** Trees stay up until Epiphany. */
export const IS_CHRISTMAS_TREE_TIME = MONTH === 11 || (MONTH === 0 && DAY <= 6)

export const IS_SANTA_TIME = MONTH === 11 && DAY <= 26
