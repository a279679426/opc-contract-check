export const MAX_CHARS = 100_000;
export const LEGAL_NOTICE = '报告供签约风险初筛与谈判准备。请结合合同全文和附件核对，重大责任或法律效力问题请交由执业律师复核。';

export const categories = [
  { id: 'payment', label: '回款与结算', icon: 'Wallet', note: '付款节点、上游回款条件' },
  { id: 'delivery', label: '交付与验收', icon: 'ClipboardCheck', note: '主观验收、加需求、反复修改' },
  { id: 'liability', label: '违约与个人责任', icon: 'Scale', note: '赔偿上限、个人担保' },
  { id: 'ip', label: '知识产权', icon: 'Fingerprint', note: '成果归属、既有素材与工具' },
  { id: 'exit', label: '解约与限制', icon: 'DoorOpen', note: '单方解约、排他与竞业' },
];

const civilCode = 'https://wb.flk.npc.gov.cn/flfg/PDF/bd53dd912c1048f2aecbaa229238334b.pdf';
const dateTerm = /(?:[0-9０-９一二三四五六七八九十百两]+\s*(?:个工作日|工作日|个自然日|自然日|日|天|个月)|[0-9０-９]{1,2}月[0-9０-９]{1,2}[日号])/;
const rules = [
  {
    id: 'third-party-payment', category: 'payment', level: 'high',
    title: '对方回款后才给你结算',
    match: /(?:甲方|客户|委托方|采购方).{0,16}(?:收到|收齐|收妥|收回).{0,18}(?:上游|最终客户|业主|第三方|终端客户).{0,15}(?:款|资金).{0,25}(?:后|方可|才).{0,20}(?:付|结算)|(?:付款|结算).{0,14}(?:以|取决于).{0,15}(?:上游|最终客户|业主|第三方).{0,15}(?:付款|回款|到账)/,
    consequence: '即使你按时交付，尾款也可能被第三方的付款进度拖住。你通常无法控制那笔回款。',
    clause: '甲方应于本合同约定的付款条件成就后［X］个工作日内向乙方付款。第三方向甲方的付款情况不影响该付款义务。',
    message: '尾款能否按我们双方的验收节点结算？上游回款时间我们无法跟进，建议在合同里把两笔付款分开。',
  },
  {
    id: 'unclear-payment', category: 'payment', level: 'medium',
    title: '尾款时间没有明确到具体期限',
    match: /(?:付款|支付|付清|结算|尾款).{0,12}(?:合理期限|适时|择期|视情况|另行通知|尽快)|(?:合理期限|适时|择期|视情况|另行通知|尽快).{0,12}(?:付款|支付|付清|结算|尾款)/,
    consequence: '你和客户可能对什么时候算逾期有不同理解，也很难安排现金流。',
    clause: '甲方应在［付款触发事件］发生后［X］个工作日内将［金额］支付至乙方指定账户。',
    message: '可以把这笔款的触发条件和付款期限写明确吗？双方财务都可以按同一个时间表安排。',
    source: { label: '《民法典》第510、511条', url: civilCode + '#page=74' },
  },
  {
    id: 'full-postpay', category: 'payment', level: 'medium',
    title: '项目完成后才收全部款项',
    match: /(?:交付|验收|服务完成).{0,20}(?:一次性|全额|全部).{0,9}(?:付款|支付|结清)|(?:验收|交付).{0,18}(?:支付|付清).{0,6}(?:合同全款|全部合同款|全部款项|100[%％])/,
    consequence: '项目期间的人力和采购成本可能由你全额垫付。项目延期也会推迟整笔收入。',
    clause: '合同生效后［X］个工作日内支付首款［金额］。乙方完成［阶段成果］后支付［金额］。验收后［X］个工作日内支付尾款［金额］。',
    message: '这个项目需要先安排人力和制作成本，能否按启动、阶段交付和验收拆开付款？',
  },
  {
    id: 'unlimited-revisions', category: 'delivery', level: 'high',
    title: '修改次数可能没有上限',
    match: /(?:无限次|不限次数|不限制次数|不限轮数).{0,14}(?:修改|返工|调整|改稿)|(?:修改|返工|调整|改稿).{0,18}(?:不限次数|无限次|不限轮数|直至|直到).{0,14}(?:满意|通过|验收)/,
    consequence: '客户可以持续提出修改。如果合同没有区分原需求与新增需求，你可能反复投入工时却无法另行收费。',
    clause: '合同费用含［X］轮针对已确认需求的修改。甲方应在约定期限内一次性汇总每轮反馈。超出范围或约定轮次的修改，由双方书面确认费用和交付周期后执行。',
    message: '为了让交付时间可控，建议在费用里约定包含几轮集中修改。新增需求或额外轮次，我们先确认费用和排期再做。',
  },
  {
    id: 'subjective-acceptance', category: 'delivery', level: 'high',
    title: '验收依赖客户的主观判断',
    match: /(?:以|达到|至|经).{0,6}(?:甲方|客户|委托方).{0,7}(?:主观满意|满意|单方认定).{0,14}(?:验收|标准|支付|为准|为止)|(?:验收).{0,14}(?:以甲方|按甲方).{0,12}(?:满意|单方认定)/,
    exclude: /(?:修改|返工|调整|改稿)|(?:不以|不得以|无需以).{0,10}(?:满意|单方认定)/,
    consequence: '如果尾款依赖验收，双方对“满意”的理解不同，交付和回款可能一起卡住。',
    clause: '双方以附件［交付清单及验收标准］验收。甲方收到交付物后［X］个工作日内书面确认，或一次性说明具体未达标项。',
    message: '咱们能否把“满意”落实到附件里的交付清单，以及客户应反馈的时间？这样两边对完成标准都有共识。',
  },
  {
    id: 'scope-change', category: 'delivery', level: 'high',
    title: '甲方可单方面增加或变更需求',
    match: /(?:甲方|客户|委托方).{0,14}(?:有权|可).{0,9}(?:自行|单方|随时).{0,8}(?:调整|增加|变更|修改).{0,12}(?:交付|服务|需求|范围|工作|内容)/,
    consequence: '项目范围变大时，你可能需要在原价和原定交付时间内做更多工作。',
    clause: '任何超出附件交付范围的变更，须经双方书面确认新增交付物、费用和工期后实施。',
    message: '后续新增需求没问题，建议先书面确认新增部分的报价和排期，原来的交付计划也好同步更新。',
    source: { label: '《民法典》第543条', url: civilCode + '#page=79' },
  },
  {
    id: 'uncapped-liability', category: 'liability', level: 'high',
    title: '赔偿范围可能超出合同收入',
    match: /(?:赔偿|承担).{0,10}(?:一切|所有|全部).{0,12}(?:损失|费用)|(?:赔偿|责任).{0,14}(?:不设上限|没有上限|无上限|不受.{0,10}限制)|(?:无限赔偿|无限连带)/,
    exclude: /(?:最高不超过|赔偿总额不超过|以.{0,18}为上限)/,
    consequence: '出问题时，对方主张的赔偿可能远高于项目收入。还要检查合同其他条款中是否另有上限和例外。',
    clause: '在法律允许的范围内，乙方在本合同项下的累计赔偿责任以［双方确认的金额］为上限。法律规定不得限制的责任及双方明确约定的例外除外。',
    message: '希望把赔偿范围和上限明确下来，使双方都能按这笔项目的规模评估。哪些情形需要例外，我们可以逐项确认。',
    review: true,
  },
  {
    id: 'personal-guarantee', category: 'liability', level: 'high',
    title: '可能涉及以个人名义承担责任',
    match: /(?:负责人|股东|法定代表人|实际控制人|签字人|本人|自然人|个人).{0,24}(?:连带(?:清偿|保证|赔偿|责任)|个人担保|提供.{0,8}担保|作为保证人)|(?:个人担保人|个人连带责任)/,
    exclude: /(?:无需|不承担|不提供|不作为).{0,10}(?:担保|保证|连带)/,
    consequence: '这类措辞可能把责任延伸到签字个人。应核对签字栏、担保附件和承担责任的具体人。',
    clause: '本合同由双方列明的签约主体承担各自义务。签署人代表其所属签约主体签署。任何个人保证均须另行明确并经相关个人书面签署。',
    message: '我方以公司名义签约，这里的个人责任能否移除？签字栏也请明确为授权代表签署。',
    review: true,
  },
  {
    id: 'broad-ip', category: 'ip', level: 'high',
    title: '成果转让可能覆盖你的旧素材和工具',
    match: /(?:既有|原有|预先存在|底层|通用).{0,18}(?:知识产权|模板|素材|工具|代码|框架|工作流).{0,28}(?:归甲方|转让给甲方|甲方所有)|(?:全部|所有|一切).{0,15}(?:知识产权|版权|著作权).{0,20}(?:归甲方|转让给甲方|甲方所有)/,
    consequence: '如果没有列明既有素材和通用工具的例外，你日后给其他客户做项目时可能遇到权属争议。还要确认交付物中的第三方素材能否转让。',
    clause: '本项目专门制作且可依法转让的交付成果权利，在甲方付清对应价款后按附件明确的范围转让。乙方既有工具、模板及第三方材料按附件所列授权范围使用。',
    message: '成品的使用权可以按项目约定。我们常用的基础工具和既有模板希望单独列明，避免影响双方以后使用。',
    review: true,
  },
  {
    id: 'early-transfer', category: 'ip', level: 'medium',
    title: '可能先转权利，之后才结款',
    match: /(?:合同签署|合同生效|成果交付|交付之日|创作完成).{0,18}(?:知识产权|著作权|版权|所有权).{0,18}(?:归甲方|转让给甲方|甲方所有)/,
    consequence: '你可能已经转让约定的成果权利，尾款却尚未到账。需要一起核对付款和权利转移的节点。',
    clause: '甲方付清对应价款后，依本合同取得约定的可转让成果权利。此前，甲方可为内部验收目的使用交付物。',
    message: '建议把成品权利转移和对应款项付清放在同一个节点。之前的内部验收照常进行。',
    review: true,
  },
  {
    id: 'unilateral-exit', category: 'exit', level: 'high',
    title: '客户可能单方面叫停项目',
    match: /(?:甲方|客户|委托方).{0,14}(?:有权|可).{0,10}(?:单方(?:面)?|随时|无理由|无条件).{0,9}(?:解除|终止|取消)|(?:解除|终止|取消).{0,15}(?:不予结算|不支付任何|无须支付|无需支付)/,
    consequence: '客户叫停时，如果缺少结算安排，已经完成的工作和已经支出的项目成本可能难以收回。',
    clause: '甲方因自身原因提前终止的，应书面通知乙方，并按双方确认的阶段成果结算已完成工作及约定可报销的已发生费用。',
    message: '项目计划有变化可以提前沟通。能否写清取消时已完成工作和已发生成本如何结算？',
  },
  {
    id: 'exclusivity', category: 'exit', level: 'medium',
    title: '条款可能限制你接其他客户',
    match: /(?:乙方|服务方|受托方).{0,20}(?:不得|禁止).{0,24}(?:其他客户|其他企业|同行|竞争对手|同类项目|同类业务|同类服务)/,
    consequence: '如果限制的对象、时间和范围太宽，你可能要为了这个订单放弃其他收入。',
    clause: '限制范围仅为附件列明的具体客户及业务，期间为［起止时间］。与本项目无关的工作及既有客户按附件处理。',
    message: '排他范围能否具体到客户、业务和时间？这样我能提前确认现有项目有没有冲突。',
  },
];

const missing = [
  {
    id: 'missing-payment', category: 'payment', level: 'check', title: '核对付款期限和节点',
    absent: (text) => !/(?:付款|支付|尾款|结算)[^。]{0,48}(?:个工作日|自然日|[日天]内|[日号]前)|(?:个工作日|自然日|[日天]内|[日号]前)[^。]{0,32}(?:付款|支付|尾款|结算)/.test(text),
    consequence: '规则未识别到明确付款期限。请核对是否另有报价单、付款计划或附件。',
    clause: '在合同或附件中列明每笔款的触发事件、金额、付款期限和收款账户。',
    message: '把首款、阶段款和尾款的日期或触发条件补进合同，方便我们双方跟进。',
  },
  {
    id: 'missing-acceptance', category: 'delivery', level: 'check', title: '核对客观验收标准',
    absent: (text) => !/验收(?:清单|指标)|验收[^。]{0,18}(?:附件|规格|指标)|(?:附件|规格|指标)[^。]{0,18}验收/.test(text),
    skipWith: 'subjective-acceptance',
    consequence: '规则未识别到明确的标准或相应附件。请核对交付规格、反馈时限和返修范围。',
    clause: '在附件列明成果、数量、格式和可核对的验收标准，并约定书面反馈期限。',
    message: '我们可以加一页验收清单，把数量、格式和完成标准写在一起吗？',
  },
  {
    id: 'missing-cap', category: 'liability', level: 'check', title: '核对赔偿责任上限',
    absent: (text) => !/(?:赔偿|责任).{0,24}(?:上限|不超过|封顶)/.test(text),
    skipWith: 'uncapped-liability',
    consequence: '规则未识别到赔偿上限。请同时检查主合同、附件和单独签署的承诺。',
    clause: '双方确认累计责任上限、适用的责任类型及例外条款。',
    message: '我们想一起确认这份合同的最高责任范围，以及有哪些例外。',
    review: true,
  },
];

const levelOrder = { high: 0, medium: 1, check: 2 };
const normalize = (value) => value.normalize('NFKC').replace(/\s+/g, ' ');

export function reviewContract(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const passages = [];
  for (const [index, line] of lines.entries()) {
    for (const part of line.matchAll(/[^。；！？;!?]+[。；！？;!?]?/g)) {
      const quote = part[0].trim();
      if (quote) passages.push({ quote, line: index + 1 });
    }
  }

  const result = [];
  for (const rule of rules) {
    const evidence = [];
    const matches = (quote) => {
      const normalized = normalize(quote).replace(/(?<=\p{Script=Han}) (?=\p{Script=Han})/gu, '');
      return rule.match.test(normalized) && !rule.exclude?.test(normalized)
        && (rule.id !== 'unclear-payment' || !dateTerm.test(normalized));
    };
    for (const [index, passage] of passages.entries()) {
      const next = passages[index + 1];
      if (matches(passage.quote)) {
        evidence.push(passage);
      } else if (next?.line === passage.line + 1 && !/[。；！？;!?]$/.test(passage.quote)
          && !/^(?:第[一二三四五六七八九十\d]+[条章节]|\d+[.、])/u.test(next.quote)
          && !matches(next.quote)) {
        const quote = lines[passage.line - 1].trimEnd().endsWith(passage.quote)
          && lines[next.line - 1].trimStart().startsWith(next.quote)
          ? passage.quote + '\n' + next.quote
          : '';
        if (quote && matches(quote)) evidence.push({ ...passage, quote });
      }
    }
    if (evidence.length) result.push({ ...rule, evidence });
  }
  const fullText = passages.map((passage) => normalize(passage.quote)).join('。');
  for (const rule of missing) {
    if (result.some((finding) => finding.id === rule.skipWith)) continue;
    if (rule.absent(fullText)) result.push({ ...rule, evidence: [] });
  }
  return result.sort((a, b) => levelOrder[a.level] - levelOrder[b.level]);
}

export const sample = `短视频制作服务合同（虚构示例）

甲方：示例品牌工作室
乙方：示例影像工作室

第一条 项目范围
乙方负责制作并交付 6 条品牌短视频。甲方有权随时变更交付要求，无需乙方同意。

第二条 费用与结算
项目总价为人民币 30,000 元。甲方收到最终客户的款项后，再向乙方支付尾款。

第三条 修改与验收
乙方应根据甲方要求进行修改，直至甲方满意为止。以甲方满意作为验收标准。

第四条 知识产权
交付时，项目所有知识产权均归甲方所有。

第五条 责任与解除
乙方承担因项目发生的全部损失，赔偿责任不设上限。甲方可随时终止本合同。`;
