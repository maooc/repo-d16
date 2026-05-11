import { Annotation } from '../types';

export const MOCK_IMAGE_URL = "https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=product%20photography%20of%20a%20wireless%20earbuds%20charging%20case%20on%20a%20white%20table%20with%20one%20earbud%20placed%20next%20to%20it%2C%20soft%20lighting&image_size=square_hd";

export const INITIAL_ANNOTATIONS: Annotation[] = [
  {
    id: 'ann-1',
    label: '耳机充电盒',
    x: 150,
    y: 200,
    width: 200,
    height: 150,
    version: 1,
    dirty: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'ann-2',
    label: '无线耳机',
    x: 400,
    y: 180,
    width: 120,
    height: 100,
    version: 1,
    dirty: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'ann-3',
    label: '桌面背景',
    x: 50,
    y: 350,
    width: 600,
    height: 150,
    version: 1,
    dirty: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];
