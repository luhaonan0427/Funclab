import { lissajous } from './lissajous.ts'
import { normal } from './normal.ts'
import { limit } from './limit.ts'
import { derivative } from './derivative.ts'
import { integral } from './integral.ts'
import { validation, type Params } from './model.ts'

export const labs = [normal, limit, derivative, integral, lissajous]
export const findLab = (id: string) => labs.find(lab => lab.id === id)
export const validRecord = (id: string, params: Params) => {
  const lab = findLab(id)
  return !!lab && !validation(lab, params)
}
