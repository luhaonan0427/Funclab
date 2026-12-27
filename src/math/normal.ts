const ROOT_TWO_PI = Math.sqrt(2 * Math.PI)

function standardize(x: number, mu: number, sigma: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(mu) || !Number.isFinite(sigma) || sigma <= 0) {
    throw new RangeError('自变量与均值必须为有限数，标准差必须为正的有限数')
  }
  const difference = x - mu
  return Number.isFinite(difference) ? difference / sigma : x / sigma - mu / sigma
}

function phi(z: number): number {
  return Math.exp(-0.5 * z * z) / ROOT_TWO_PI
}

/** 正态概率密度，单位是横轴单位的倒数。 */
export function pdf(x: number, mu = 0, sigma = 1): number {
  const z = standardize(x, mu, sigma)
  // 在尾部先合并对数，避免密度在除以很小的标准差之前就下溢。
  const density = Math.abs(z) > 37
    ? Math.exp(-0.5 * z * z - Math.log(ROOT_TWO_PI) - Math.log(sigma))
    : phi(z) / sigma
  if (!Number.isFinite(density)) throw new RangeError('密度超出数值范围')
  return density
}

/** 计算非负 z 的标准正态右尾面积，避免用接近 1 的数相减。 */
function rightTail(z: number): number {
  if (z < 2) {
    // 从 0 到 z 的面积等于 φ(z) 乘以 z + z³/3 + z⁵/(3·5) + …
    let term = z
    let sum = z
    for (let k = 3; term > Number.EPSILON * sum; k += 2) {
      term *= z * z / k
      sum += term
    }
    return 0.5 - phi(z) * sum
  }
  if (z >= 39) return 0
  // Mills 比的连分式，在 z ≥ 2 的区域从末端向前求值。
  let remainder = 0
  for (let k = 128; k > 0; k--) remainder = k / (z + remainder)
  return phi(z) / (z + remainder)
}

/** 累积分布函数 P(X ≤ x)。 */
export function cdf(x: number, mu = 0, sigma = 1): number {
  const z = standardize(x, mu, sigma)
  const tail = rightTail(Math.abs(z))
  return z <= 0 ? tail : 1 - tail
}

/** 区间概率，允许区间退化成单点。 */
export function probability(a: number, b: number, mu = 0, sigma = 1): number {
  const l = standardize(a, mu, sigma)
  const r = standardize(b, mu, sigma)
  if (a > b) throw new RangeError('左端点不能大于右端点')
  if (a === b) return 0

  // 窄区间直接使用辛普森公式，保留原区间宽度，避免相减丢失有效位数。
  const width = (b - a) / sigma
  if (width * Math.max(1, Math.abs(l), Math.abs(r)) < 0.001) {
    return width * ((phi(l) + 4 * phi((l + r) / 2) + phi(r)) / 6)
  }
  if (l >= 0) return rightTail(l) - rightTail(r)
  if (r <= 0) return rightTail(-r) - rightTail(-l)
  return 1 - rightTail(-l) - rightTail(r)
}
