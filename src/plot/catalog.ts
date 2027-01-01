export type Example = {
  label: string
  formula: string
  display: string
  domain: [number, number]
  color: string
  // The thumbnail has its own compact window independent of the main plot.
  thumbnail: string
}

const blue = '#3855ec', teal = '#008779', violet = '#8852d1', orange = '#d5621e'
export const examples: Example[] = [
  { label:'一次', formula:'2x+1', display:'2x + 1', domain:[-4,4], color:blue, thumbnail:'M3 28L37 4' },
  { label:'二次', formula:'x^2', display:'x²', domain:[-4,4], color:violet, thumbnail:'M3 4Q20 54 37 4' },
  { label:'三次', formula:'x^3-3x', display:'x³ − 3x', domain:[-2.3,2.3], color:teal, thumbnail:'M2 30C11 -36 28 68 38 2' },
  { label:'反比例', formula:'1/x', display:'1 / x', domain:[-5,5], color:orange, thumbnail:'M2 19Q17 20 17 30M23 2Q23 12 38 13' },
  { label:'绝对值', formula:'abs(x)', display:'|x|', domain:[-5,5], color:teal, thumbnail:'M3 5L20 27L37 5' },
  { label:'平方根', formula:'sqrt(x)', display:'√x', domain:[-1,9], color:violet, thumbnail:'M4 28Q4 16 36 5' },
  { label:'正弦', formula:'sin(x)', display:'sin x', domain:[-7,7], color:blue, thumbnail:'M2 16C7 -17 14 49 20 16S33 49 38 16' },
  { label:'余弦', formula:'cos(x)', display:'cos x', domain:[-7,7], color:teal, thumbnail:'M2 5C6 5 7 27 11 27S16 5 20 5S25 27 29 27S34 5 38 5' },
  { label:'正切', formula:'tan(x)', display:'tan x', domain:[-5,5], color:orange, thumbnail:'M2 21Q7 18 8 2M12 30C15 7 25 25 28 2M32 30Q33 14 38 12' },
  { label:'指数', formula:'2^x', display:'2ˣ', domain:[-4,4], color:violet, thumbnail:'M2 28C27 28 32 17 37 3' },
  { label:'自然对数', formula:'ln(x)', display:'ln x', domain:[-1,8], color:blue, thumbnail:'M5 30C6 13 11 9 37 4' },
  { label:'复合函数', formula:'sin(x)/x', display:'sin x / x', domain:[-10,10], color:teal, thumbnail:'M2 20C7 24 9 30 14 14Q20 -6 26 14C31 30 33 24 38 20' },
  { label:'阶跃函数', formula:'if(x<0,-1,1)', display:'±1', domain:[-4,4], color:blue, thumbnail:'M2 25H17M23 7H38M20 22a3 3 0 1 0 .01 0M20 6v2' },
  { label:'单点改值', formula:'if(x=0,2,sin(x)/x)', display:'f(0) = 2', domain:[-6,6], color:violet, thumbnail:'M2 26Q9 29 17 16M23 16Q31 29 38 26M20 12a3 3 0 1 0 .01 0M20 3v2' },
]

// The limit lesson has a known removable discontinuity. Its location cannot
// reliably be recovered by sampling, particularly after the user pans the plot.
export const isSinc = (source:string)=>source.toLowerCase().replace(/\s/g,'').replace(/^sinx\//,'sin(x)/')==='sin(x)/x'

export function initialFormula(id: string, params: Record<string, number>) {
  if (id === 'limit') return 'sin(x)/x'
  if (id === 'derivative' || id === 'integral') return 'x^2'
  if (id === 'normal') {
    const { mu, sigma } = params
    const offset = mu === 0 ? 'x' : '(x' + (mu > 0 ? '-' : '+') + Math.abs(mu) + ')'
    return 'exp(-(' + offset + '/' + sigma + ')^2/2)/(' + sigma + '*sqrt(2*pi))'
  }
  return 'sin(x)'
}
