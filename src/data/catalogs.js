// AOSUO 产品目录数据 —— 以后新增系列只需在数组末尾复制一行对象即可。
//
// 字段说明：
//   id         唯一标识（React key / 锚点）
//   titleZh    中文标题
//   titleEn    英文标题（封面与书脊大写展示）
//   color      封面主色（低饱和哑光）
//   themeBg    详情沉浸页背景深色
//   coverImage 封面配图（留空 '' 时使用内置线稿插画）
//   summary    一句话简介 { zh, en }
//   specs      代表型号 / 规格列表 [{ zh, en }]
//   pdfUrl     PDF 目录下载地址（暂无真实文件时填 '#'）
//
// 分类顺序、产品名称与图片均取自 AOSUO 中文站（cn.prosthetic-as.com）的七个产品分类。

export const catalogs = [
  {
    id: 'prosthetic-feet',
    titleZh: '假足',
    titleEn: 'Prosthetic Feet',
    color: '#6E563E',
    themeBg: '#3a2f22',
    coverImage: '/assets/images/products/foot.webp',
    summary: {
      zh: '碳纤储能脚、双轴脚与 SACH 静踝脚，覆盖从基础步行到运动级的活动需求。',
      en: 'Carbon energy-storing, double-axis and SACH feet — from basic walking to athletic use.',
    },
    specs: [
      { zh: '分趾碳纤维脚 AS52', en: 'Split-toe carbon fiber foot AS52' },
      { zh: '碳纤维储能脚 ASC8', en: 'Carbon fiber energy-storing foot ASC8' },
      { zh: 'SACH 静踝脚 AS10C', en: 'SACH foot AS10C' },
    ],
    pdfUrl: '#',
  },
  {
    id: 'knee-joints',
    titleZh: '假腿膝关节',
    titleEn: 'Knee Joints',
    color: '#222326',
    themeBg: '#161719',
    coverImage: '/assets/images/products/knee.webp',
    summary: {
      zh: '四杆气动、多轴液压与机械锁膝，按 K1–K4 活动等级匹配阻尼。',
      en: 'Four-bar pneumatic, multi-axis hydraulic and locking knees, matched to K1–K4 activity levels.',
    },
    specs: [
      { zh: '四杆气动膝关节 ASP3', en: 'Four-bar pneumatic knee joint ASP3' },
      { zh: '多轴液压膝关节 4A70-H65', en: 'Multi-axis hydraulic knee joint 4A70-H65' },
      { zh: '轴承锁膝关节 3A15', en: 'Bearing lock knee joint 3A15' },
    ],
    pdfUrl: '#',
  },
  {
    id: 'lower-limb-parts',
    titleZh: '下肢假肢部件',
    titleEn: 'Lower Limb Parts',
    color: '#2E3E52',
    themeBg: '#1d2735',
    coverImage: '/assets/images/products/parts.webp',
    summary: {
      zh: '锁具、管接头与支撑套，把接受腔、膝关节和假脚连成一条稳定的传力链。',
      en: 'Locks, tube adapters and support sleeves that tie socket, knee and foot into one load path.',
    },
    specs: [
      { zh: '铝合金板锁 4A89-2', en: 'Aluminum alloy plate lock 4A89-2' },
      { zh: '凝胶盖锁 620A-4', en: 'Gel cover lock 620A-4' },
      { zh: '铝合金锁管 AS51-34AL', en: 'Aluminum alloy lock tube AS51-34AL' },
    ],
    pdfUrl: '#',
  },
  {
    id: 'prosthetic-machines',
    titleZh: '义肢机',
    titleEn: 'Prosthetic Machines',
    color: '#7B8187',
    themeBg: '#494f54',
    coverImage: '/assets/images/products/machine.webp',
    summary: {
      zh: '真空管、烤箱、磨床与平板柜，服务假肢装配车间的成型、打磨与对线。',
      en: 'Vacuum tubes, ovens, grinding machines and flat-bed cabinets for the fitting workshop.',
    },
    specs: [
      { zh: '骨科机真空管 PM19', en: 'Orthopedic vacuum tube PM19' },
      { zh: '假肢烤箱 AS94', en: 'Prosthetic oven AS94' },
      { zh: '自吸磨床 AS802', en: 'Grinding machine AS802' },
    ],
    pdfUrl: '#',
  },
  {
    id: 'hip-joints',
    titleZh: '假肢髋关节',
    titleEn: 'Hip Joints',
    color: '#6B3641',
    themeBg: '#3b1e26',
    coverImage: '/assets/images/products/hip.webp',
    summary: {
      zh: '四杆与单轴髋关节，带伸展辅助与锁定结构，用于髋离断和大腿截肢。',
      en: 'Four-bar and single-axis hip joints with extension assist and lock options.',
    },
    specs: [
      { zh: '四杆髋关节 7A6', en: 'Four-bar hip joint 7A6' },
      { zh: '单轴髋关节 7E5', en: 'Single-axis hip joint 7E5' },
      { zh: '单轴髋关节 7E4', en: 'Single-axis hip joint 7E4' },
    ],
    pdfUrl: '#',
  },
  {
    id: 'cosmetics',
    titleZh: '假肢美容',
    titleEn: 'Prosthetic Cosmetics',
    color: '#2A4B3D',
    themeBg: '#162b23',
    coverImage: '/assets/images/products/cosmetic.webp',
    summary: {
      zh: '装饰袜、内衬与外观罩，让假肢在袖口与鞋口之间看起来自然。',
      en: 'Decoration socks, liners and cosmetic covers that make the limb look natural.',
    },
    specs: [
      { zh: '优越性能内衬 SPDT', en: 'Superior performance liner SPDT' },
      { zh: 'BK 装饰袜', en: 'BK decoration socks' },
      { zh: 'AK 外观罩 AKFC-6A21', en: 'AK cosmetic cover AKFC-6A21' },
    ],
    pdfUrl: '#',
  },
  {
    id: 'raw-materials',
    titleZh: '假肢原材料',
    titleEn: 'Raw Materials',
    color: '#47494E',
    themeBg: '#26282c',
    coverImage: '/assets/images/products/raw.webp',
    summary: {
      zh: '碳纤布、弹力袜、颜料膏与成型耗材，支撑自有层压与修型工艺。',
      en: 'Carbon cloth, stockinettes, pigment paste and consumables for our own lamination shop.',
    },
    specs: [
      { zh: '假腿碳纤维布', en: 'Prosthetic leg carbon fiber cloth' },
      { zh: '假肢碳纤维弹力袜', en: 'Carbon fiber stockinette' },
      { zh: '假体颜料膏 ASPP', en: 'Pigment paste ASPP' },
    ],
    pdfUrl: '#',
  },
  {
    id: 'orthotics',
    titleZh: '矫形',
    titleEn: 'Orthotics',
    color: '#3E5C57',
    themeBg: '#1f2e2b',
    coverImage: '/assets/images/orthotics/ortho-067-0.webp',
    summary: {
      zh: '固定支具、护膝、足弓垫板与矫正鞋，来自矫形配套供应商的完整辅件。',
      en: 'Braces, knee supports, arch plates and corrective shoes from our orthotic supply line.',
    },
    specs: [
      { zh: '固定护膝', en: 'Fixed knee brace' },
      { zh: '矫正足弓垫板', en: 'Corrective arch plate' },
      { zh: '矫正鞋', en: 'Corrective shoes' },
    ],
    pdfUrl: '#',
  },
  {
    id: 'liner',
    titleZh: '衬垫',
    titleEn: 'Liners',
    color: '#4A4356',
    themeBg: '#262232',
    coverImage: '/assets/images/liner/liner-001.webp',
    summary: {
      zh: '锁具型、密封型与凝胶型残肢衬垫，附官网尺码对照，后续加入国产系列。',
      en: 'Locking, sealing and gel liners with official sizing charts; domestic lines to follow.',
    },
    specs: [
      { zh: '密封圈硅胶套 USLSL', en: 'Sealing ring silicone liner USLSL' },
      { zh: '舒适型凝胶套', en: 'Comfort gel liner' },
      { zh: '智能密封圈凝胶套', en: 'Smart seal gel liner' },
    ],
    pdfUrl: '#',
  },
];