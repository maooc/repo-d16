# 图片标注协作冲突模拟器

一个基于 React 19 + TypeScript + Vite 开发的图片标注协作冲突模拟工具，用于演示多人协作场景下的标注冲突检测与合并流程。

---

## 目录

- [快速开始](#快速开始)
- [项目概述](#项目概述)
- [数据结构设计](#数据结构设计)
- [冲突合并逻辑详解](#冲突合并逻辑详解)
- [示例标注数据说明](#示例标注数据说明)
- [使用流程](#使用流程)
- [技术栈](#技术栈)
- [项目结构](#项目结构)

---

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

启动后访问：**http://localhost:5173/**（或终端显示的其他端口）

### 其他命令

| 命令 | 说明 |
|------|------|
| `npm run build` | 构建生产版本到 `dist/` 目录 |
| `npm run preview` | 预览生产构建结果 |
| `npx tsc --noEmit` | 运行 TypeScript 类型检查 |

---

## 项目概述

### 核心功能

1. **图片标注**：在图片上绘制矩形标注框，支持拖拽移动
2. **冲突模拟**：模拟远端协作者同时修改同一个标注
3. **冲突检测**：自动检测版本号差异和内容差异
4. **冲突解决**：提供三种合并策略
5. **历史记录**：保存所有冲突记录供追溯

### 设计理念

本项目模拟了一个**乐观锁**的协作场景：
- 每个标注都有 `version` 版本号
- 每次修改都会递增版本号
- 当本地版本与远端版本不一致时，触发冲突检测
- 用户可以选择如何合并冲突

---

## 数据结构设计

### 1. 标注对象 (Annotation)

标注是系统的核心数据结构，包含位置、标签、版本号等信息。

```typescript
interface Annotation {
  id: string;           // 唯一标识符，如 'ann-1'
  label: string;        // 标签名称，如 '耳机充电盒'
  x: number;            // X 坐标（左上角，基于原始图片尺寸）
  y: number;            // Y 坐标（左上角）
  width: number;        // 标注框宽度
  height: number;       // 标注框高度
  version: number;      // 版本号（冲突检测的关键）
  dirty: boolean;       // 是否有未同步的本地修改
  createdAt: number;    // 创建时间戳
  updatedAt: number;    // 最后更新时间戳
}
```

#### 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | string | 唯一标识，用于区分不同标注 |
| `label` | string | 显示在标注框上方的标签名称 |
| `x`, `y` | number | 标注框左上角坐标（基于原始图片像素） |
| `width`, `height` | number | 标注框的宽高（像素） |
| `version` | number | 版本号，每次同步后递增 |
| `dirty` | boolean | 本地修改标记，`true` 表示有未同步的修改 |
| `createdAt` | number | 创建时间戳（毫秒） |
| `updatedAt` | number | 最后更新时间戳（毫秒） |

### 2. 冲突记录 (ConflictRecord)

当检测到冲突时，系统会创建冲突记录，保存冲突发生时的本地和远端版本快照。

```typescript
interface ConflictRecord {
  id: string;              // 冲突记录唯一标识
  annotationId: string;    // 关联的标注 ID
  localVersion: Annotation;  // 冲突发生时的本地版本
  remoteVersion: Annotation; // 冲突发生时的远端版本
  resolved: boolean;        // 是否已解决
  resolution?: 'keep-local' | 'use-remote' | 'manual'; // 解决方式
  mergedVersion?: Annotation; // 合并后的最终版本
  timestamp: number;        // 冲突发生时间
}
```

#### 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | string | 冲突记录的唯一标识 |
| `annotationId` | string | 哪个标注产生的冲突 |
| `localVersion` | Annotation | 冲突时本地版本的完整快照 |
| `remoteVersion` | Annotation | 冲突时远端版本的完整快照 |
| `resolved` | boolean | 是否已解决 |
| `resolution` | string | 解决方式：保留本地/采用远端/手动合并 |
| `mergedVersion` | Annotation | 合并后的最终版本 |
| `timestamp` | number | 冲突发生的时间戳 |

---

## 冲突合并逻辑详解

### 一、冲突检测机制

#### 1. 检测触发时机

冲突检测在以下情况触发：

```
当用户点击"模拟远端协作者更新"按钮时：
┌─────────────────────────────────────────────────────────────┐
│  1. 生成一个随机修改的远端版本                                 │
│     - 标签名称随机变化                                        │
│     - 位置坐标随机偏移                                        │
│     - 尺寸大小随机调整                                        │
│     - 版本号 +1                                               │
│                                                             │
│  2. 检查是否触发冲突                                          │
│     ├─ 本地标注有 dirty 标记？ → 是，触发冲突                 │
│     └─ 版本号不同 且 内容有差异？ → 是，触发冲突              │
└─────────────────────────────────────────────────────────────┘
```

#### 2. 核心检测函数

**文件位置**：`src/utils/helpers.ts:11-29`

```typescript
// 检查两个标注内容是否有差异
export const isAnnotationDifferent = (a: Annotation, b: Annotation): boolean => {
  return (
    a.label !== b.label ||     // 标签不同
    a.x !== b.x ||             // X 坐标不同
    a.y !== b.y ||             // Y 坐标不同
    a.width !== b.width ||     // 宽度不同
    a.height !== b.height      // 高度不同
  );
};

// 检测是否存在冲突
export const detectConflict = (
  localAnnotation: Annotation,
  remoteAnnotation: Annotation
): boolean => {
  // 条件：版本号不同 且 内容有差异
  if (localAnnotation.version !== remoteAnnotation.version) {
    return isAnnotationDifferent(localAnnotation, remoteAnnotation);
  }
  return false;
};
```

#### 3. 实际应用中的检测逻辑

**文件位置**：`src/App.tsx:61-90`

```typescript
const handleSimulateRemoteUpdate = useCallback(() => {
  if (!selectedAnnotationId) return;

  const localAnnotation = annotations.find((a) => a.id === selectedAnnotationId);
  const remoteAnnotation = remoteAnnotations.find((a) => a.id === selectedAnnotationId);
  if (!localAnnotation || !remoteAnnotation) return;

  // 模拟远端协作者的修改
  const updatedRemote = simulateRemoteUpdate(remoteAnnotation);

  // 更新远端状态
  setRemoteAnnotations((prev) =>
    prev.map((a) => (a.id === selectedAnnotationId ? updatedRemote : a))
  );

  // ========== 冲突检测逻辑 ==========
  // 触发冲突的条件（满足任一即可）：
  // 1. 本地有未保存修改 (dirty: true)
  // 2. 版本号不同 且 内容有差异
  
  if (localAnnotation.dirty || isAnnotationDifferent(localAnnotation, updatedRemote)) {
    if (detectConflict(localAnnotation, updatedRemote) || localAnnotation.dirty) {
      // 创建冲突记录
      const conflict = createConflictRecord(localAnnotation, updatedRemote);
      setConflicts((prev) => [...prev, conflict]);
      setActiveConflictId(conflict.id);
    }
  } else {
    // 无冲突，直接用远端版本更新本地
    setAnnotations((prev) =>
      prev.map((a) => (a.id === selectedAnnotationId ? updatedRemote : a))
    );
  }
}, [...]);
```

#### 4. 冲突场景示例

```
场景 1：本地修改后触发冲突

初始状态：
本地版本: v1, dirty: false
远端版本: v1

用户修改本地标注：
本地版本: v1, dirty: true  ← 版本号不变，仅标记 dirty

点击"模拟远端更新"：
远端版本: v2（修改了内容）

冲突检测：
localAnnotation.dirty = true → 触发冲突！

=========================================

场景 2：版本号不同触发冲突

初始状态：
本地版本: v1, dirty: false
远端版本: v1

用户未修改本地，直接点击"模拟远端更新"：
远端版本: v2（修改了内容）

冲突检测：
版本号: v1 != v2
内容: 有差异
→ 触发冲突！

=========================================

场景 3：无冲突

初始状态：
本地版本: v1, dirty: false
远端版本: v1

用户未修改，模拟远端更新（版本号+1但内容相同）：
远端版本: v2（内容与本地相同）

冲突检测：
版本号: v1 != v2
内容: 无差异
→ 无冲突，直接用远端更新本地
```

---

### 二、冲突解决策略

当检测到冲突后，用户有三种解决方式：

#### 策略对比

| 策略 | 说明 | 版本处理 | 适用场景 |
|------|------|----------|----------|
| **保留本地** | 使用你的所有修改 | max(本地, 远端) + 1 | 你的修改更重要 |
| **采用远端** | 使用协作者的修改 | max(本地, 远端) + 1 | 协作者的修改更重要 |
| **手动合并** | 自定义标签、位置、尺寸 | max(本地, 远端) + 1 | 需要选择性合并 |

#### 核心合并函数

**文件位置**：`src/utils/helpers.ts:45-84`

```typescript
export const resolveConflict = (
  conflict: ConflictRecord,
  strategy: MergeStrategy,
  manualMerge?: Partial<Annotation>
): Annotation => {
  const now = Date.now();
  
  // 版本号规则：取本地和远端版本号的最大值，然后 +1
  // 这样确保合并后的版本号高于冲突双方
  const baseVersion = Math.max(
    conflict.localVersion.version, 
    conflict.remoteVersion.version
  );

  switch (strategy) {
    // ========== 策略 1：保留本地 ==========
    case 'keep-local':
      return {
        ...conflict.localVersion,   // 使用本地所有属性
        version: baseVersion + 1,   // 版本号递增
        dirty: false,               // 重置 dirty 标记
        updatedAt: now,
      };

    // ========== 策略 2：采用远端 ==========
    case 'use-remote':
      return {
        ...conflict.remoteVersion,  // 使用远端所有属性
        version: baseVersion + 1,
        dirty: false,
        updatedAt: now,
      };

    // ========== 策略 3：手动合并 ==========
    case 'manual':
      return {
        ...conflict.localVersion,   // 以本地为基础
        ...manualMerge,             // 应用用户自定义值
        version: baseVersion + 1,
        dirty: false,
        updatedAt: now,
      };
  }
};
```

#### 版本号递增规则

```
示例：

冲突前：
本地版本: v1（你修改了标签）
远端版本: v2（协作者修改了位置）

解决冲突：
合并后版本号 = max(1, 2) + 1 = v3

结果：
本地版本: v3, dirty: false
远端版本: v3, dirty: false

这样下次修改时，双方都从 v3 开始
```

#### 合并后状态更新

**文件位置**：`src/App.tsx:92-123`

```typescript
const handleResolveConflict = useCallback(
  (conflictId: string, strategy: MergeStrategy, manualMerge?: Partial<Annotation>) => {
    const conflict = conflicts.find((c) => c.id === conflictId);
    if (!conflict) return;

    // 1. 生成合并后的标注
    const mergedAnnotation = resolveConflict(conflict, strategy, manualMerge);

    // 2. 更新本地标注状态
    setAnnotations((prev) =>
      prev.map((a) => (a.id === conflict.annotationId ? mergedAnnotation : a))
    );

    // 3. 同步远端标注状态（确保双方一致）
    setRemoteAnnotations((prev) =>
      prev.map((a) => (a.id === conflict.annotationId ? mergedAnnotation : a))
    );

    // 4. 更新冲突记录（标记为已解决）
    setConflicts((prev) =>
      prev.map((c) =>
        c.id === conflictId
          ? {
              ...c,
              resolved: true,
              resolution: strategy,
              mergedVersion: mergedAnnotation,
            }
          : c
      )
    );

    // 5. 关闭冲突面板
    setActiveConflictId(null);
  },
  [conflicts]
);
```

---

### 三、冲突解决流程图

```
┌─────────────────────────────────────────────────────────────────┐
│                        冲突解决流程                               │
└─────────────────────────────────────────────────────────────────┘

                              ┌──────────┐
                              │ 检测到冲突 │
                              └────┬─────┘
                                   │
                                   ▼
                    ┌────────────────────────┐
                    │  显示冲突面板            │
                    │  - 本地版本 vs 远端版本   │
                    │  - 标签、位置、尺寸对比    │
                    └───────────┬────────────┘
                                │
          ┌─────────────────────┼─────────────────────┐
          │                     │                     │
          ▼                     ▼                     ▼
   ┌─────────────┐       ┌─────────────┐       ┌─────────────┐
   │  保留本地    │       │  采用远端    │       │  手动合并    │
   └──────┬──────┘       └──────┬──────┘       └──────┬──────┘
          │                     │                     │
          ▼                     ▼                     ▼
   ┌─────────────┐       ┌─────────────┐       ┌─────────────┐
   │ 使用本地    │       │ 使用远端    │       │ 用户自定义   │
   │ 所有属性    │       │ 所有属性    │       │ 标签/位置/尺寸│
   └──────┬──────┘       └──────┬──────┘       └──────┬──────┘
          │                     │                     │
          └─────────────────────┼─────────────────────┘
                                │
                                ▼
                    ┌────────────────────────┐
                    │  版本号递增             │
                    │  max(本地, 远端) + 1   │
                    └───────────┬────────────┘
                                │
                                ▼
                    ┌────────────────────────┐
                    │  同步本地和远端状态      │
                    │  标记冲突为已解决        │
                    │  保存合并后的版本        │
                    └───────────┬────────────┘
                                │
                                ▼
                         ┌─────────────┐
                         │   冲突解决   │
                         └─────────────┘
```

---

## 示例标注数据说明

### Mock 图片

**URL**：
```
https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=product%20photography%20of%20a%20wireless%20earbuds%20charging%20case%20on%20a%20white%20table%20with%20one%20earbud%20placed%20next%20to%20it%2C%20soft%20lighting&image_size=square_hd
```

**图片描述**：
> 白色桌面上的无线耳机充电盒产品摄影，旁边放着一只耳机，柔和光线。

---

### 三个标注对象详解

**文件位置**：`src/data/mockData.ts`

```typescript
export const INITIAL_ANNOTATIONS: Annotation[] = [
  // ========== 标注 1：耳机充电盒 ==========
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
  
  // ========== 标注 2：无线耳机 ==========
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
  
  // ========== 标注 3：桌面背景 ==========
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
```

---

### 标注位置图解

假设原始图片尺寸为 **1024 × 1024** 像素：

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         图片区域 (1024×1024)                    │
│                                                                 │
│                                                                 │
│        ┌──────────────────────────────────────┐                │
│        │         (400, 180)                   │                │
│        │  ┌─────────────────┐                 │                │
│        │  │                 │                 │                │
│        │  │    无线耳机      │                 │                │
│        │  │   (120×100)     │                 │                │
│        │  │                 │                 │                │
│        │  └─────────────────┘                 │                │
│        │                                      │                │
│        │  ┌──────────────────────────────┐   │                │
│        │  │                              │   │                │
│        │  │         耳机充电盒            │   │                │
│        │  │         (200×150)            │   │                │
│        │  │                              │   │                │
│        │  │         (150, 200)           │   │                │
│        │  └──────────────────────────────┘   │                │
│        │                                      │                │
│        └──────────────────────────────────────┘                │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                                                          │  │
│  │                     桌面背景                              │  │
│  │                     (600×150)                            │  │
│  │                                                          │  │
│  │              (50, 350)                                   │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

### 各标注用途说明

| 标注 ID | 标签 | 坐标 (x, y) | 尺寸 (宽×高) | 设计用途 |
|---------|------|-------------|--------------|----------|
| `ann-1` | **耳机充电盒** | (150, 200) | 200 × 150 | **主要产品标注**，用于演示核心标注功能。这是图片中的主体对象，尺寸较大，位置居中，适合作为默认选中的标注。 |
| `ann-2` | **无线耳机** | (400, 180) | 120 × 100 | **次要产品标注**，用于演示多对象标注场景。尺寸较小，位于主产品旁，展示如何同时标注多个相关对象。 |
| `ann-3` | **桌面背景** | (50, 350) | 600 × 150 | **环境/背景标注**，用于演示大区域标注。横跨图片底部，展示如何标注非产品类的背景区域。 |

---

### 标注设计考量

1. **不同尺寸**：三个标注尺寸不同（大、中、大横向），测试不同尺寸标注框的显示效果
2. **不同位置**：分布在图片的不同区域，测试标注框在各个位置的渲染
3. **不同语义**：产品（充电盒）、部件（耳机）、环境（桌面），覆盖常见的标注场景
4. **默认选中**：`ann-1` 作为第一个标注，页面加载时默认选中，方便用户直接开始操作

---

## 使用流程

### 快速演示

#### 步骤 1：页面加载

打开应用后：
- 自动加载 mock 图片（耳机充电盒产品图）
- 自动选中第一个标注（**耳机充电盒**）
- 右侧显示标注编辑器

#### 步骤 2：修改标注

**方式一：使用编辑器**
- 在右侧编辑器修改 **标签名称**（如改为"我的充电盒"）
- 或修改 **位置坐标** (X, Y)
- 或修改 **尺寸** (宽, 高)
- 修改后，状态会变为 **"本地修改"**（橙色显示）

**方式二：直接拖拽**
- 在画布上点击选中标注框（已默认选中）
- 按住鼠标左键拖动标注框
- 松开后位置自动更新

#### 步骤 3：模拟远端冲突

点击编辑器底部的 **"模拟远端协作者更新"** 按钮：
- 系统会生成一个随机修改的远端版本
- 标签名称会变化（如加上"远端修改"后缀）
- 位置坐标会随机偏移
- 尺寸大小会随机调整
- 版本号 +1

#### 步骤 4：查看冲突差异

冲突面板会自动展开，显示：

| 左侧 | 右侧 |
|------|------|
| **本地版本**（你的修改） | **远端版本**（模拟协作者） |
| 你的标签名称 | 随机修改的标签 |
| 你的位置坐标 | 随机偏移的位置 |
| 你的尺寸大小 | 随机调整的尺寸 |
| 版本号 v1 | 版本号 v2 |

#### 步骤 5：解决冲突

选择以下三种方式之一：

**方式 A：保留本地**（蓝色按钮）
- 点击 **"保留本地"** 按钮
- 使用你的所有修改
- 版本号递增为 v3

**方式 B：采用远端**（橙色按钮）
- 点击 **"采用远端"** 按钮
- 使用协作者的修改
- 版本号递增为 v3

**方式 C：手动合并**（紫色按钮）
- 点击 **"手动合并"** 按钮
- 展开手动合并面板
- 自定义标签、位置、尺寸
- 点击 **"确认合并"**

#### 步骤 6：查看历史

冲突历史列表显示所有记录：
- **绿色左侧边框**：已解决的冲突
- **红色左侧边框**：待处理的冲突
- 点击任意记录可在冲突面板查看详情

#### 步骤 7：重置

点击右上角 **"重置为初始数据"** 按钮：
- 恢复所有标注到初始状态
- 清空冲突历史
- 重新选中第一个标注

---

### 完整流程图

```
┌─────────────────────────────────────────────────────────────────┐
│                         使用流程                                 │
└─────────────────────────────────────────────────────────────────┘

                              开始
                               │
                               ▼
                    ┌────────────────────┐
                    │   页面加载          │
                    │  - 加载 mock 图片   │
                    │  - 默认选中标注 1   │
                    └──────────┬─────────┘
                               │
                               ▼
                    ┌────────────────────┐
                    │   修改标注          │
                    │  - 编辑器修改       │
                    │  - 或拖拽移动       │
                    │  → 标记为 dirty     │
                    └──────────┬─────────┘
                               │
                               ▼
                    ┌────────────────────┐
                    │ 模拟远端更新        │
                    │ 点击按钮触发        │
                    └──────────┬─────────┘
                               │
                    ┌──────────┴──────────┐
                    │                     │
                    ▼                     ▼
           ┌─────────────┐        ┌─────────────┐
           │  检测到冲突  │        │  无冲突      │
           │  (有差异)   │        │  (无差异)    │
           └──────┬──────┘        └──────┬──────┘
                  │                        │
                  ▼                        ▼
         ┌────────────────┐       ┌────────────────┐
         │ 显示冲突面板    │       │ 直接更新本地   │
         │ 对比版本差异    │       │ 同步远端版本   │
         └───────┬────────┘       └───────┬────────┘
                 │                         │
                 ▼                         │
        ┌──────────────────┐               │
        │ 选择解决策略      │               │
        │                  │               │
        │ ┌──────────────┐ │               │
        │ │ 保留本地     │ │               │
        │ │ 采用远端     │ │               │
        │ │ 手动合并     │ │               │
        │ └──────────────┘ │               │
        └───────┬──────────┘               │
                │                          │
                ▼                          │
        ┌──────────────────┐               │
        │  合并后的版本     │               │
        │  - 版本号 +1      │               │
        │  - dirty: false   │               │
        │  - 同步本地+远端  │               │
        └───────┬──────────┘               │
                │                          │
                └──────────┬───────────────┘
                           │
                           ▼
                    ┌────────────────────┐
                    │  更新画布标注       │
                    │  记录到冲突历史     │
                    └──────────┬─────────┘
                               │
                               ▼
                              结束
```

---

## 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| React | 19.x | 前端框架 |
| TypeScript | 5.7.x | 类型安全 |
| Vite | 6.x | 构建工具 |
| CSS3 | - | 样式（原生 CSS） |

### 依赖列表

**生产依赖**：
```json
{
  "react": "^19.0.0",
  "react-dom": "^19.0.0"
}
```

**开发依赖**：
```json
{
  "@types/react": "^19.0.0",
  "@types/react-dom": "^19.0.0",
  "@vitejs/plugin-react": "^4.3.4",
  "typescript": "~5.7.2",
  "vite": "^6.0.0"
}
```

---

## 项目结构

```
vite-react-app/
├── src/
│   ├── components/                    # UI 组件
│   │   ├── Canvas.tsx                 # 画布组件
│   │   │                              # - 图片渲染
│   │   │                              # - 标注框渲染（含响应式缩放）
│   │   │                              # - 拖拽交互
│   │   ├── Canvas.css                 # 画布样式
│   │   │
│   │   ├── AnnotationEditor.tsx       # 标注编辑器
│   │   │                              # - 标签、位置、尺寸编辑
│   │   │                              # - 版本号和状态显示
│   │   │                              # - 模拟远端更新按钮
│   │   ├── AnnotationEditor.css       # 编辑器样式
│   │   │
│   │   ├── ConflictPanel.tsx          # 冲突面板
│   │   │                              # - 本地/远端版本对比
│   │   │                              # - 三种解决策略
│   │   │                              # - 手动合并表单
│   │   ├── ConflictPanel.css          # 冲突面板样式
│   │   │
│   │   ├── HistoryList.tsx            # 冲突历史列表
│   │   │                              # - 显示所有冲突记录
│   │   │                              # - 标记解决状态
│   │   │                              # - 点击查看详情
│   │   └── HistoryList.css            # 历史列表样式
│   │
│   ├── data/
│   │   └── mockData.ts                # Mock 数据
│   │                                  # - MOCK_IMAGE_URL: 图片地址
│   │                                  # - INITIAL_ANNOTATIONS: 初始标注
│   │
│   ├── types/
│   │   └── index.ts                   # TypeScript 类型定义
│   │                                  # - Annotation 接口
│   │                                  # - ConflictRecord 接口
│   │                                  # - MergeStrategy 类型
│   │                                  # - AppState 接口
│   │
│   ├── utils/
│   │   └── helpers.ts                 # 核心工具函数
│   │                                  # - generateId(): 生成唯一 ID
│   │                                  # - deepClone(): 深拷贝
│   │                                  # - isAnnotationDifferent(): 内容差异检测
│   │                                  # - detectConflict(): 冲突检测
│   │                                  # - createConflictRecord(): 创建冲突记录
│   │                                  # - resolveConflict(): 冲突合并
│   │                                  # - simulateRemoteUpdate(): 模拟远端修改
│   │
│   ├── App.tsx                        # 主应用组件
│   │                                  # - 状态管理（本地/远端标注、冲突）
│   │                                  # - 冲突检测和处理逻辑
│   │                                  # - 组件组合
│   ├── App.css                        # 主应用样式
│   ├── main.tsx                       # 应用入口
│   └── index.css                      # 全局样式
│
├── index.html                         # HTML 模板
├── package.json                       # 项目配置
├── tsconfig.json                      # TypeScript 配置
├── tsconfig.node.json                 # Node 环境 TypeScript 配置
├── vite.config.ts                     # Vite 配置
└── README.md                          # 本文档
```

---

## 核心文件说明

### 1. `src/utils/helpers.ts` - 核心逻辑

这是冲突检测和合并的核心文件，包含以下关键函数：

| 函数 | 说明 |
|------|------|
| `generateId()` | 生成唯一 ID（时间戳 + 随机字符串） |
| `deepClone<T>()` | 深拷贝对象（用于创建版本快照） |
| `isAnnotationDifferent()` | 检查两个标注内容是否有差异 |
| `detectConflict()` | 检测是否存在冲突 |
| `createConflictRecord()` | 创建冲突记录（保存双方版本快照） |
| `resolveConflict()` | 根据策略合并冲突 |
| `simulateRemoteUpdate()` | 模拟远端协作者的修改 |

### 2. `src/App.tsx` - 主应用

状态管理：
- `annotations` - 本地标注状态
- `remoteAnnotations` - 远端标注状态（模拟协作者）
- `conflicts` - 冲突记录列表
- `selectedAnnotationId` - 当前选中的标注
- `activeConflictId` - 当前激活的冲突

### 3. `src/components/Canvas.tsx` - 画布组件

**响应式缩放机制**：
- 标注坐标基于**原始图片尺寸**存储
- 显示时根据图片实际显示宽度计算缩放比例
- 公式：`显示坐标 = 原始坐标 × 缩放比例`
- 拖拽时：`显示偏移 → 逆缩放 → 原始坐标`

这样确保无论图片显示多大，标注的坐标始终基于原始图片尺寸，保证数据的一致性。

---

## 扩展建议

如果需要扩展这个项目，可以考虑：

1. **添加真实 WebSocket**：替换模拟的远端更新为真实的多人协作
2. **添加标注类型**：支持圆形、多边形等更多标注形状
3. **添加属性面板**：支持为标注添加自定义属性（颜色、置信度等）
4. **添加撤销/重做**：使用历史记录栈实现操作回滚
5. **添加导出功能**：导出标注数据为 JSON 或 CSV
6. **添加键盘快捷键**：支持 Delete 删除、方向键移动等

---

## License

MIT License

---

## 最后更新

2026-04-28
