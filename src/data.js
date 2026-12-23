export const BRAND = 'AOSUO';

export const nav = [
  { to: '/products', label: { zh: '产品', en: 'Products' } },
  { to: '/technology', label: { zh: '技术与智造', en: 'Technology' } },
  { to: '/about', label: { zh: '关于', en: 'About' } },
  { to: '/contact', label: { zh: '联系', en: 'Contact' } }
];

export const links = {
  whatsapp: 'https://wa.me/8619312548860',
  email: 'edward@aosuo-prosthetic.com'
};

export const hero = {
  eyebrow: { zh: 'AOSUO · 假肢部件', en: 'AOSUO · Prosthetic Components' },
  headline: { zh: '为步态而精密。', en: 'Machined for the human stride.' },
  sub: {
    zh: '我们为全球 60 多个国家和地区的康复机构制造假脚、膝关节与碳纤部件，把每一件打磨到经得起长期穿戴。',
    en: 'We machine prosthetic feet, knee joints and carbon components for clinics in 60+ countries — finished to a standard that holds up, step after step.'
  },
  ctaPrimary: { zh: '获取报价', en: 'Request Quote' },
  ctaSecondary: { zh: '浏览产品', en: 'Explore products' }
};

export const stats = [
  { value: 60, suffix: '+', label: { zh: '出口国家和地区', en: 'Countries exported' } },
  { value: 500, suffix: '+', label: { zh: '合作装配机构', en: 'Partner clinics' } },
  { value: 20, suffix: '', label: { zh: '年部件制造经验', en: 'Years manufacturing' } },
  { static: 'ISO 13485', label: { zh: '医疗器械质量体系', en: 'Medical quality system' } }
];

export const productsSection = {
  eyebrow: { zh: '精选产品线', en: 'Selected Components' },
  title: { zh: '为装配师留出空间，为使用者留住节奏。', en: 'Room for the prosthetist, rhythm for the wearer.' },
  link: { zh: '查看详情', en: 'Explore' }
};

export const products = [
  {
    title: { zh: '多轴膝关节', en: 'Knee Joint' },
    line: { zh: '多轴几何，稳定支撑与自然摆动', en: 'Polycentric geometry, stable stance, natural swing' },
    image: '/assets/images/hero-knee.jpg'
  },
  {
    title: { zh: '碳纤储能脚板', en: 'Carbon Fiber Foot' },
    line: { zh: '落地蓄能，离地回弹', en: 'Stores energy at heel strike, returns it at toe-off' },
    image: '/assets/images/product-foot.jpg'
  },
  {
    title: { zh: 'SACH 静踝脚', en: 'SACH Foot' },
    line: { zh: '实心踝，缓震跟，耐用免维护', en: 'Solid ankle, cushion heel, maintenance-free' },
    image: '/assets/images/product-sach.jpg'
  }
];

export const craft = {
  eyebrow: { zh: '工艺与制造', en: 'Craft & Manufacturing' },
  title: { zh: '把一件部件，做到看不见的耐心。', en: 'The patience you never see, in every part.' },
  body: [
    {
      zh: '碳纤的铺层方向与层数，决定了一条脚板回弹的“脾气”。我们把每一档刚度固化成工艺文件，再用恒温固化与 CNC 加工，保证每一片的差异足够小。',
      en: 'Fibre orientation and ply count decide how a foot returns energy. We fix every stiffness grade in process documents, then rely on controlled curing and CNC finishing to keep variation small.'
    },
    {
      zh: '与皮肤长期接触的部件，只用可拆洗、可更换的材料。衬垫、脚套、绑带都是独立物料，售后可以单独补件。',
      en: 'Anything that lives against skin is removable and replaceable. Liners, shells and straps are separate parts, so after-sales can replace just one piece.'
    }
  ],
  image: '/assets/images/hero-knee.jpg',
  capabilities: [
    { title: { zh: 'CNC 精密加工', en: 'CNC Precision' }, body: { zh: '多轴数控加工金属承力件，公差控制在丝级，保证同型号一致。', en: 'Multi-axis CNC machining of load parts to tight tolerances for piece-to-piece consistency.' } },
    { title: { zh: '碳纤层压', en: 'Carbon Lamination' }, body: { zh: '按刚度铺层，恒温固化，让回弹曲线可复现。', en: 'Layup by stiffness grade with controlled curing for repeatable return curves.' } },
    { title: { zh: '厂内检测', en: 'In-house Testing' }, body: { zh: '静载、循环疲劳与防护等级验证，出厂前要能说出每一件的参数。', en: 'Static load, cyclic fatigue and IP validation before anything ships.' } }
  ]
};

export const cta = {
  title: { zh: '下一步，交给我们。', en: 'Let us take the next step.' },
  sub: {
    zh: '无论您是康复机构、经销商，还是寻找 OEM 伙伴，我们都会在 1–2 个工作日内回复。',
    en: 'Rehabilitation clinic, distributor or OEM partner — we reply within one to two working days.'
  },
  button: { zh: '联系我们', en: 'Contact us' }
};

export const footer = {
  desc: {
    zh: 'AOSUO 是专注假肢部件的制造商：SACH 脚、膝关节、碳纤脚板与硅胶配件。',
    en: 'AOSUO is a prosthetic-components manufacturer: SACH feet, knee joints, carbon fiber feet and silicone accessories.'
  },
  productsTitle: { zh: '产品', en: 'Products' },
  companyTitle: { zh: '公司', en: 'Company' },
  contactTitle: { zh: '联系', en: 'Contact' },
  products: [
    { to: '/products', label: { zh: '膝关节', en: 'Knee Joints' } },
    { to: '/products', label: { zh: 'SACH 脚', en: 'SACH Feet' } },
    { to: '/products', label: { zh: '碳纤脚板', en: 'Carbon Fiber Foot' } }
  ],
  company: [
    { to: '/technology', label: { zh: '技术与智造', en: 'Technology' } },
    { to: '/about', label: { zh: '关于 AOSUO', en: 'About AOSUO' } },
    { to: '/contact', label: { zh: '联系与询盘', en: 'Contact & inquiry' } }
  ],
  tradingLabel: { zh: '贸易主体', en: 'Trading entity' },
  trading: 'Shijiazhuang Aosuo International Trade Co., Ltd.',
  factoryLabel: { zh: '制造工厂', en: 'Manufacturer' },
  factory: 'Hebei Linkwell Rehabilitation Equipment Co., Ltd.',
  emailLabel: { zh: '邮箱', en: 'Email' },
  email: 'edward@aosuo-prosthetic.com',
  whatsappLabel: { zh: 'WhatsApp', en: 'WhatsApp' },
  whatsapp: '+86 19312548860',
  legal: {
    zh: '© 2026 AOSUO · Shijiazhuang Aosuo International Trade Co., Ltd.',
    en: '© 2026 AOSUO · Shijiazhuang Aosuo International Trade Co., Ltd.'
  }
};
