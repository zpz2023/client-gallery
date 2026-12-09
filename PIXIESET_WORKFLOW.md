# Pixieset 风格工作流程改进方案

## 🎯 当前问题

### ❌ 现有工作流（复杂）
```
1. 上传所有照片到画廊
2. 去"Photo Sets"标签页
3. 点击"Create Category"
4. 点击"Edit Photos"打开模态窗口
5. 在大型网格中选择照片（150张中选45张）
6. 点击"Save"
7. 重复步骤3-6为每个分类
```

**问题：**
- 太多步骤
- 选择照片时需要在大型网格中找
- 没有在上传时组织
- 不能快速移动照片

---

## ✅ Pixieset 工作流（简单）

### 方案 A：上传时选择 Set（推荐）
```
1. 创建 Sets（Ceremony, Reception, Portraits）
2. 选择 "Upload to: Ceremony"
3. 拖拽仪式照片上传 → 自动进入 Ceremony
4. 切换到 "Upload to: Reception"  
5. 拖拽宴会照片上传 → 自动进入 Reception
✓ 完成！照片已组织好
```

### 方案 B：侧边栏拖拽（备选）
```
1. 上传所有照片
2. 侧边栏显示：[All Photos] [Ceremony] [Reception]
3. 在照片列表中，每张照片有下拉菜单
4. 点击 "Move to..." 选择 Set
5. 或拖拽照片到侧边栏的 Set
```

---

## 🎨 新 UI 设计

### 上传页面（方案 A）

```
┌────────────────────────────────────────┐
│ Gallery: Wedding - Smith              │
│                                        │
│ Upload to Set:  [All Photos ▼]        │
│                 [+ Create New Set]     │
│                                        │
│ ┌────────────────────────────────────┐│
│ │   Drop photos here                  ││
│ │   or click to choose files          ││
│ │                                      ││
│ │   Photos will be added to:          ││
│ │   📁 All Photos                     ││
│ └────────────────────────────────────┘│
│                                        │
│ Quick organize:                        │
│ [All Photos] [Ceremony] [Reception]    │
│                                        │
│ Uploaded (45 photos):                  │
│ ┌──┬──┬──┐ Set: Ceremony ▼            │
│ │✓ │✓ │✓ │ [Move Selected]            │
│ └──┴──┴──┘                             │
└────────────────────────────────────────┘
```

**工作流程：**
1. 选择 "Upload to: Ceremony"
2. 上传照片
3. 照片自动标记为 Ceremony
4. 如需调整，使用下拉菜单快速移动

### 管理页面（方案 B）

```
┌────────────────────────────────────────────┐
│ ┌─────────┐  Photos (150)                 │
│ │ Sets    │                                │
│ │─────────│  [All] [Ceremony] [Reception] │
│ │All (150)│                                │
│ │Ceremony │  ┌───┬───┬───┬───┬───┐       │
│ │  (45)   │  │ 1 │ 2 │ 3 │ 4 │ 5 │       │
│ │Reception│  │ ⋮ │Set│ ⋮ │Set│ ⋮ │       │
│ │  (67)   │  └─▼─┴─▼─┴─▼─┴─▼─┴─▼─┘       │
│ │Portraits│       Ceremony ▼              │
│ │  (23)   │                                │
│ │         │  Bulk: [Select All]           │
│ │+ Add Set│      [Move to Set ▼]          │
│ └─────────┘                                │
└────────────────────────────────────────────┘
```

**工作流程：**
1. 侧边栏显示所有 Sets
2. 点击 Set 查看其中的照片
3. 每张照片有下拉菜单快速移动
4. 或选择多张照片批量移动

---

## 🚀 实现计划

### 阶段 1：上传时选择 Set（最重要）

**UploadManager 改进：**
```tsx
// 添加 Set 选择器
const [uploadToSet, setUploadToSet] = useState<string | null>(null);
const [sets, setSets] = useState<GallerySet[]>([]);

// 上传区域上方
<div className="mb-4">
  <label>Upload to Set:</label>
  <select value={uploadToSet || ""} onChange={...}>
    <option value="">All Photos</option>
    {sets.map(set => (
      <option value={set.id}>{set.name}</option>
    ))}
  </select>
  <button onClick={createNewSet}>+ Create New Set</button>
</div>
```

**API 修改：**
```ts
// /api/admin/galleries/[slug]/photos
// 接受 setId 参数
POST /api/admin/galleries/[slug]/photos
Body: { file, width, height, setId?: string }

// 上传后自动分配到 Set
if (setId) {
  await addPhotoToSet(slug, setId, photo.file);
}
```

### 阶段 2：照片列表快速分配

**照片列表组件：**
```tsx
<div className="photo-item">
  <img src={photo.src} />
  <select value={photo.setId} onChange={moveToSet}>
    <option value="">All Photos</option>
    {sets.map(set => <option>{set.name}</option>)}
  </select>
</div>
```

### 阶段 3：侧边栏导航（可选）

**管理页面布局：**
```tsx
<div className="flex">
  {/* 左侧边栏 */}
  <aside className="w-64">
    <h3>Sets</h3>
    <nav>
      <button>All Photos (150)</button>
      {sets.map(set => (
        <button>{set.name} ({set.photoIds.length})</button>
      ))}
      <button>+ Add Set</button>
    </nav>
  </aside>
  
  {/* 主内容区 */}
  <main className="flex-1">
    <PhotoGrid photos={currentPhotos} />
  </main>
</div>
```

---

## 📊 对比

| 特性 | 当前 | Pixieset 风格 | 改进 |
|------|------|--------------|------|
| **创建 Set** | 单独页面 | 上传页面 | ✅ 更快 |
| **分配照片** | 大型模态窗口 | 上传时/下拉菜单 | ✅ 更简单 |
| **查看 Set** | 点击导航标签 | 侧边栏/标签 | ✅ 更清晰 |
| **移动照片** | 重新打开模态窗口 | 下拉菜单 | ✅ 更快 |
| **批量操作** | 全选后保存 | 选择后移动 | ✅ 更灵活 |

---

## 🎯 优先级

### 高优先级（必须）
1. ✅ **上传时选择 Set** - 最重要的改进
2. ✅ **快速创建 Set** - 在上传页面直接创建
3. ✅ **照片下拉菜单** - 快速移动到其他 Set

### 中优先级（推荐）
4. ✅ **批量移动** - 选择多张照片批量移动
5. ✅ **上传状态显示 Set** - 显示照片上传到哪个 Set

### 低优先级（可选）
6. ⚪ **侧边栏导航** - 如果有更多 Sets
7. ⚪ **拖拽排序** - 拖拽照片到 Set（技术复杂）

---

## 💡 用户体验流程

### 情景 1：婚礼摄影师上传 200 张照片

**Pixieset 风格（新）：**
```
1. 创建 Sets: Ceremony, Reception, Portraits
   时间: 30秒

2. 选择 "Upload to: Ceremony"
3. 上传仪式照片（45张）
   时间: 2分钟

4. 切换到 "Upload to: Reception"  
5. 上传宴会照片（67张）
   时间: 3分钟

6. 切换到 "Upload to: Portraits"
7. 上传肖像照片（35张）
   时间: 2分钟

✓ 总时间: 7.5分钟
✓ 照片已完全组织好！
```

**当前方式（旧）：**
```
1. 上传所有200张照片
   时间: 8分钟

2. 创建 Ceremony Set
3. 打开照片选择器
4. 在150张照片中找到并选择45张仪式照片
   时间: 5分钟

5. 创建 Reception Set  
6. 在照片中找到并选择67张宴会照片
   时间: 7分钟

7. 创建 Portraits Set
8. 选择35张肖像照片
   时间: 4分钟

✓ 总时间: 24分钟
❌ 容易选错照片
```

**时间节省：70%！**

---

## 🎨 UI 改进细节

### 上传区域上方的 Set 选择器
```tsx
<div className="mb-6 rounded-2xl border-2 border-line bg-line-light/30 p-6">
  <div className="flex items-center gap-4">
    <label className="text-sm font-medium text-ink">
      Upload photos to:
    </label>
    <select 
      className="flex-1 rounded-full border-2 border-line px-6 py-3"
      value={uploadToSet || ""}
      onChange={(e) => setUploadToSet(e.target.value || null)}
    >
      <option value="">📁 All Photos</option>
      {sets.map(set => (
        <option key={set.id} value={set.id}>
          📂 {set.name} ({set.photoIds.length} photos)
        </option>
      ))}
    </select>
    <button 
      onClick={() => setShowCreateSet(true)}
      className="btn-pill btn-secondary"
    >
      + New Set
    </button>
  </div>
  
  {uploadToSet && (
    <p className="mt-3 text-sm text-muted">
      ✓ Uploaded photos will be automatically added to this set
    </p>
  )}
</div>
```

### 照片列表中的快速操作
```tsx
<div className="photo-item group">
  <img src={photo.src} />
  
  {/* 悬停时显示的控制栏 */}
  <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100">
    <select 
      className="rounded-full bg-white/95 px-3 py-1 text-sm shadow-soft"
      value={getPhotoSet(photo.id)}
      onChange={(e) => movePhotoToSet(photo.id, e.target.value)}
    >
      <option value="">All Photos</option>
      {sets.map(set => (
        <option value={set.id}>{set.name}</option>
      ))}
    </select>
  </div>
</div>
```

---

## ✅ 总结

### 核心改进
1. **上传时组织** - 不再是事后整理
2. **下拉菜单快速移动** - 不需要打开大型模态窗口
3. **实时反馈** - 看到照片立即被分配
4. **更少点击** - 2-3步 vs 7-8步

### 时间节省
- **创建和组织 Sets**: 70% 更快
- **找照片**: 不再需要在大网格中搜索
- **调整分配**: 下拉菜单 vs 重新打开模态窗口

### 用户体验
✅ 更符合摄影师工作流程  
✅ 上传时就完成组织  
✅ 快速调整不费力  
✅ 清晰看到每个 Set 的内容  

---

**下一步：实现这个 Pixieset 风格的简化工作流程！** 🚀
