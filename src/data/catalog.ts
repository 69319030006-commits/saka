import type { Product } from '../types/store';

export const HERO_IMAGE_URL = '/src/assets/images/hero_athletic_runner_1797957305336.jpg';

export const INITIAL_CATALOG: Product[] = [
  {
    id: 'saka-aero-tee',
    name: 'SAKA Aero Mesh Running Tee',
    category: 'running',
    price: 890,
    description:
      'เสื้อวิ่งผ้าตาข่ายไมโครรูพรุนน้ำหนักเบาเป็นพิเศษ ช่วยระบายเหงื่อและอากาศได้รวดเร็ว ตัดเย็บแบบตะเข็บเรียบลดการเสียดสีตลอดระยะวิ่ง',
    fabric: '100% Recycled Polyester Micro-Mesh (115 GSM)',
    color: 'Charcoal',
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 42,
    imageUrl: '/src/assets/images/product_running_tee_1797957304450.jpg',
    tag: 'ขายดี',
  },
  {
    id: 'saka-pace-shorts',
    name: 'SAKA 2-in-1 Pace Training Shorts',
    category: 'training',
    price: 1190,
    description:
      'กางเกงเทรนนิ่ง 2-in-1 พร้อมซับในกระชับกล้ามเนื้อและกระเป๋าซิปด้านข้างสำหรับโทรศัพท์หรือกุญแจ ยืดหยุ่น 4 ทิศทาง รองรับทุกท่าออกกำลังกาย',
    fabric: '88% Technical Nylon / 12% Elastane',
    color: 'Matte Black',
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 35,
    imageUrl: '/src/assets/images/product_training_shorts_1797957306398.jpg',
    tag: 'แนะนำ',
  },
  {
    id: 'saka-shell-jacket',
    name: 'SAKA Windblock Running Shell',
    category: 'outerwear',
    price: 2290,
    description:
      'แจ็กเก็ตวิ่งกันลมน้ำหนักเบา เคลือบกันละอองน้ำ พร้อมซิปหน้ากันน้ำและคอเสื้อตั้งทรง ป้องกันลมเช้าและพับเก็บใส่กระเป๋าได้สะดวก',
    fabric: 'Lightweight Ripstop Nylon DWR Finish',
    color: 'Slate Gray',
    sizes: ['M', 'L', 'XL'],
    stock: 18,
    imageUrl: '/src/assets/images/product_track_jacket_1797957304894.jpg',
    tag: 'รุ่นจำกัด',
  },
  {
    id: 'saka-compress-set',
    name: 'SAKA Pro Seamless Compression Set',
    category: 'compression',
    price: 1690,
    description:
      'ชุดรัดกล้ามเนื้อไร้ตะเข็บทั้งเสื้อแขนยาวและกางเกงขายาว ช่วยพยุงกล้ามเนื้อและลดอาการล้าระหว่างการฝึกซ้อมความเข้มข้นสูง',
    fabric: '76% Nylon / 24% High-Recovery Spandex',
    color: 'Dark Graphite',
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 24,
    imageUrl: '/src/assets/images/product_compression_tights_1797957305026.jpg',
  },
  {
    id: 'saka-terry-hoodie',
    name: 'SAKA Heavyweight Training Hoodie',
    category: 'outerwear',
    price: 1890,
    description:
      'เสื้อฮู้ดวอร์มอัปผ้า French Terry เนื้อแน่นอยู่ทรง ระบายอากาศดีเยี่ยมสำหรับสวมใส่ก่อน-หลังเข้ายิมหรือใช้ในชีวิตประจำวัน',
    fabric: '80% Combed Cotton / 20% Polyester (380 GSM)',
    color: 'Bone White',
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 27,
    imageUrl: '/src/assets/images/product_athletic_hoodie_1797957305304.jpg',
    tag: 'สินค้าใหม่',
  },
  {
    id: 'saka-track-kit',
    name: 'SAKA Track Session Complete Kit',
    category: 'running',
    price: 1850,
    description:
      'เซตชุดวิ่งสำหรับวันลงคอร์ตและซ้อมความเร็ว ประกอบด้วยเสื้อ Aero Mesh และกางเกงวิ่งน้ำหนักเบาในโทนสีดำด้านแมตช์ลงตัว คุ้มกว่าซื้อแยกชิ้น',
    fabric: 'Micro-Mesh Polyester & 4-Way Stretch Woven',
    color: 'Obsidian Black',
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 15,
    imageUrl: HERO_IMAGE_URL,
    tag: 'เซตสุดคุ้ม',
  },
];
