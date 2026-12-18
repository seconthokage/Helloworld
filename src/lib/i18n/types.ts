/** Same shape as T, but every leaf is a plain string. */
export type Dict<T> = { [K in keyof T]: T[K] extends string ? string : Dict<T[K]> }

/** Dot-path keys of all string leaves. */
export type Paths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>
}[keyof T & string]
