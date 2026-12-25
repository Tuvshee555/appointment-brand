// Questions every salon gets that are not about booking or a price: a discount, a bank account, a
// VAT receipt, a job, children, health, coming without a booking. They used to fall through, or
// start the wrong flow («дансаар шилжүүлэх» read as moving an appointment). Patterns run on the
// Cyrillic normal form plus the customer's own text; the answers are written in turn.ts.
export type Everyday =
  | 'peeled'
  | 'discount'
  | 'transfer'
  | 'receipt'
  | 'job'
  | 'gift_card'
  | 'health'
  | 'children'
  | 'men'
  | 'walk_in'
  | 'refund_policy'
  | 'staff_days'
  | 'repair'
  | 'brand'
  | 'by_phone'
  | 'combo_price'

const PATTERNS: [Everyday, RegExp][] = [
  ['peeled', /(?:ховхр|ховхор|хуурч|гууж|хугарч|hovhr|hovhor)\S*.{0,40}?(?:\d+\s*(?:хоног|өдөр|honog|udur)|дөнгөж|танай|tanai)|(?:\d+\s*(?:хоног|өдөр|honog|udur)|танай|tanai).{0,40}?(?:ховхр|ховхор|хуурч|hovhr|hovhor)/iu],
  ['repair', /(?:хумс\S*|сунгалт\S*|hums\S*)\s+(?:\S+\s+)?(?:хугар|салчих|хагар|hugar|salchih)/iu],
  ['brand', /(?:брэнд|ямар\s+фирм|brend|\bbrand)/iu],
  ['by_phone', /(?:утсаар|utsaar)\s+(?:захиал|ярь|яри|цаг|zahial|yari)/iu],
  ['combo_price', /(?:маникюр|manikur|manicure)\S*.{0,20}(?:педикюр|pedikur|pediqur|pedicure)\S*.{0,30}(?:хэд|үнэ|нийл|hed|une)/iu],
  ['health', /(?:жирэмс|хөхүүл|харшил|мөөгөнцөр|чихрийн\s+шижин|хагалгаа|jirems|harshil|allerg|pregnan)/iu],
  ['children', /(?:хүүхдэд|хүүхдээ|хүүхдийн\s+хумс|охиндоо|охинд\s|huuhded|huuhdee|\bohindoo|(?:^|\s)\d{1,2}\s*(?:настай|nastai))/iu],
  ['gift_card', /(?:бэлгийн\s+карт|бэлэг\S*\s+карт|belgiin\s+kart|gift\s*card)/iu],
  ['job', /(?:ажлын\s+байр|ажилтан\s+ав|мастер\s+ав(?:ах|на|даг)|ажилд\s+(?:ор|ав)|анкет|ajiltan\s+av|\bvacanc|\bhiring\b)/iu],
  ['receipt', /(?:баримт|barimt|нөат|\bnuat\b|\bvat\b)/iu],
  ['transfer', /(?:(?:^|\s)данс(?:\s|$|аар|руу|ны|аа|ан)|(?:^|\s)dans(?:aar|aa|nii|iin|ruu)?(?=\s|$)|bank\s+transfer)/iu],
  ['discount', /(?:хямдр|буулга|купон|урамшуул|hyamdr|buulga|discount|coupon|promo)/iu],
  ['refund_policy', /(?:цуцал(?:бал|вал)|болиул(?:бал|вал)|tsutsalbal|tsutslaval)|(?:урьдчилгаа|мөнгө)\S*\s+(?:\S+\s+)?буцаа|if\s+i\s+cancel/iu],
  ['walk_in', /(?:(?:одоо|шууд|odoo|shuud)\s+(?:\S+\s+)?(?:очиж|очих|очвол|ирж|ирвэл|ochij|ochih|irj)|захиалгагүй)/iu],
  ['men', /(?:эрчүүд|эрэгтэй\s+хүн|эр\s+хүн|erchuud|eregtei\s+hun)/iu],
]
const DAYS = /(?:хэзээ|ямар\s+өдөр|аль\s+өдөр|амардаг|hezee|yamar\s+udur|which\s+days|when\s+(?:does|is))/iu

export function everydayQuestion(probe: string, namesStaff: boolean): Everyday | null {
  if (namesStaff && DAYS.test(probe)) return 'staff_days'
  return PATTERNS.find(([, re]) => re.test(probe))?.[0] ?? null
}
