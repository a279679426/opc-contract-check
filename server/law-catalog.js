const civilCode = 'https://wb.flk.npc.gov.cn/flfg/PDF/bd53dd912c1048f2aecbaa229238334b.pdf';
const copyright = 'https://wb.flk.npc.gov.cn/flfg/PDF/3d00c03d87cf4863878081a3e1b54638.pdf';
const smePayment = 'https://www.miit.gov.cn/gyhxxhb/jgsj/zxqyj/mtjj/art/2025/art_719b4798fae444ee86004342f992a33b.html';

function civilArticle(number, page, categories, summary) {
  return {
    id: `civil-${number}`, label: `《民法典》第${number}条`, categories, summary,
    url: `${civilCode}#page=${page}`, version: '2021 年 1 月 1 日施行',
  };
}

// Manually curated summaries. Every reference links back to the official publication.
export const lawCatalog = [
  civilArticle(506, 73, ['liability'], '造成对方人身损害，或因故意、重大过失造成对方财产损失的免责约定受到该条限制。'),
  civilArticle(509, 74, ['payment', 'delivery'], '履行以合同约定为基础，并应按合同性质等因素承担通知、协助、保密等义务。'),
  civilArticle(510, 74, ['payment', 'delivery'], '质量、价款等约定不明时，可以协议补充。未能补充时，结合相关条款或交易习惯确定。'),
  civilArticle(511, 74, ['payment', 'delivery'], '约定不明且按第510条仍无法确定时，该条提供质量、履行期限等事项的补充规则。'),
  civilArticle(543, 79, ['delivery'], '双方达成一致可以变更合同。核对原约定、后续变更和双方确认记录。'),
  civilArticle(563, 82, ['exit'], '该条列举法定解除的事由。约定解除还需要结合合同另行核查。'),
  civilArticle(566, 83, ['exit'], '解除后的处理取决于合同性质与履行情况，可能涉及补救与赔偿。'),
  civilArticle(577, 85, ['liability', 'payment', 'delivery'], '未按合同履行时，可能承担继续履行、补救或赔偿损失等违约责任。'),
  civilArticle(584, 86, ['liability'], '违约损失赔偿与违约造成的损失相关，并受到订约时可预见范围的限制。'),
  civilArticle(585, 86, ['liability'], '双方可以约定违约金或损失计算方式，符合条件时法院或仲裁机构可依请求调整。'),
  civilArticle(684, 98, ['liability'], '保证合同通常会约定被保证的债权、债务履行期限、保证方式、范围和期间。'),
  {
    id: 'copyright-19', label: '《著作权法》第19条', categories: ['ip'],
    summary: '委托作品的著作权归属可在合同中约定。没有明确约定时，归属规则见该条。',
    version: '2020 年修正，2021 年 6 月 1 日施行', url: copyright + '#page=4',
  },
  {
    id: 'sme-payment-9', label: '《保障中小企业款项支付条例》第9条', categories: ['payment'],
    summary: '大型企业向中小企业采购货物、工程或服务时，该条限制挂钩第三方付款。须先核对主体划型、交易类型及时间。',
    version: '2025 年修订，2025 年 6 月 1 日施行', url: smePayment,
  },
];

const articlesById = new Map(lawCatalog.map((article) => [article.id, article]));

export function verifyLawReferences(ids, category) {
  const verified = [];
  let unverified = 0;
  for (const id of new Set(ids)) {
    const article = articlesById.get(id);
    if (!article?.categories.includes(category)) {
      unverified++;
      continue;
    }
    const { label, url, summary, version } = article;
    verified.push({ label, url, summary, version });
  }
  return { verified, unverified };
}
