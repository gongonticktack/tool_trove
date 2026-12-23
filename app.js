// 技術スタック — /api/tools から取得し、失敗時は Supabase REST へ直接フォールバック

// 日英切り替え（localStorageで保持）
const I18N = {
  ja: {
    title: "技術スタック",
    headerSub: "面白そうなOSSレジストリ",
    langButton: "🌐 English",
    langAria: "Switch to English",
    paletteAria: "カラーパレット",
    summaryAria: "集計",
    summaryTools: "ツール",
    summaryCategories: "カテゴリ",
    controlsAria: "検索と絞り込み",
    searchPlaceholder: "検索（名前・概要・ライセンス）",
    categoryAria: "カテゴリ",
    categoryAll: "カテゴリ：すべて",
    verdictAria: "判定",
    verdictAll: "判定：すべて",
    verdict: { ok: "商用OK", caution: "要確認", excluded: "対象外" },
    status: {
      undecided: "未判定",
      want: "試したい",
      testing: "検証中",
      adopted: "採用",
      rejected: "見送り",
    },
    license: "ライセンス",
    statusLabel: "状態",
    tocAria: "目次",
    tocTitle: "探検マップ",
    tocDice: "おまかせジャンプ",
    tocSub: (clusters, cats, n) =>
      "全" + clusters + "地方・" + cats + "の街・" + n + "ツール",
    landed: (name, category) => "「" + name + "」（" + category + "）に着陸！",
    countUnit: "件",
    noResults: "該当するツールがありません。",
    loadFailed: "データの取得に失敗しました。",
    footer: "データ： Supabase（tech_stack_tools）",
  },
  en: {
    title: "Tool Trove",
    headerSub: "An OSS registry worth exploring",
    langButton: "🌐 日本語",
    langAria: "日本語に切り替える",
    paletteAria: "Color palette",
    summaryAria: "Summary",
    summaryTools: "Tools",
    summaryCategories: "Categories",
    controlsAria: "Search and filters",
    searchPlaceholder: "Search (name, summary, license)",
    categoryAria: "Category",
    categoryAll: "Category: All",
    verdictAria: "Verdict",
    verdictAll: "Verdict: All",
    verdict: { ok: "Commercial OK", caution: "Needs review", excluded: "Excluded" },
    status: {
      undecided: "Undecided",
      want: "Want to try",
      testing: "Testing",
      adopted: "Adopted",
      rejected: "Passed",
    },
    license: "License",
    statusLabel: "Status",
    tocAria: "Contents",
    tocTitle: "Exploration Map",
    tocDice: "Surprise jump",
    tocSub: (clusters, cats, n) =>
      clusters + " regions · " + cats + " towns · " + n + " tools",
    landed: (name, category) => 'Landed on "' + name + '" (' + category + ")!",
    countUnit: " items",
    noResults: "No matching tools.",
    loadFailed: "Failed to load data.",
    footer: "Data: Supabase (tech_stack_tools)",
  },
};

const CLUSTER_EN = {
  "3D・ビジョン地方": "3D & Vision Region",
  "ロボット・物理地方": "Robotics & Physics Region",
  "AI・データ地方": "AI & Data Region",
  "自動化・開発地方": "Automation & Dev Region",
  "その他の地方": "Other Regions",
};

let lang = "ja";
try {
  if (localStorage.getItem("tool-trove-lang") === "en") lang = "en";
} catch (e) {}
let loadFailed = false;

function t() {
  return I18N[lang];
}

function categoryLabel(category) {
  if (lang !== "en") return category;
  const tool = allTools.find((x) => x.category === category && x.category_en);
  return (tool && tool.category_en) || CATEGORY_EN[category] || category;
}

function clusterLabel(cluster) {
  if (lang !== "en") return cluster;
  return CLUSTER_EN[cluster] || cluster;
}

// カード内テキスト: 英語カラム → 組み込み英訳 → 日本語 の順でフォールバック
function toolText(tool, field) {
  if (lang === "en") {
    return (
      tool[field + "_en"] ||
      (TOOL_EN[tool.name] && TOOL_EN[tool.name][field + "_en"]) ||
      tool[field]
    );
  }
  return tool[field];
}

function applyLanguage() {
  const d = t();
  document.documentElement.lang = lang;
  document.title = d.title;
  const setText = (id, text) => {
    const node = document.getElementById(id);
    if (node) node.textContent = text;
  };
  setText("site-title", d.title);
  setText("header-sub", d.headerSub);
  setText("summary-label-tools", d.summaryTools);
  setText("summary-label-categories", d.summaryCategories);
  setText("toc-title", d.tocTitle);
  setText("toc-dice-label", d.tocDice);
  setText("footer-text", d.footer);
  const langButton = document.getElementById("lang-button");
  if (langButton) {
    langButton.textContent = d.langButton;
    langButton.setAttribute("aria-label", d.langAria);
  }
  const paletteButton = document.getElementById("palette-button");
  if (paletteButton) paletteButton.setAttribute("aria-label", d.paletteAria);
  const paletteMenu = document.getElementById("palette-menu");
  if (paletteMenu) paletteMenu.setAttribute("aria-label", d.paletteAria);
  const summary = document.getElementById("summary");
  if (summary) summary.setAttribute("aria-label", d.summaryAria);
  const controls = document.querySelector(".controls");
  if (controls) controls.setAttribute("aria-label", d.controlsAria);
  const toc = document.getElementById("toc");
  if (toc) toc.setAttribute("aria-label", d.tocAria);
  const search = document.getElementById("search");
  if (search) search.placeholder = d.searchPlaceholder;
  const catSelect = document.getElementById("filter-category");
  if (catSelect) {
    catSelect.setAttribute("aria-label", d.categoryAria);
    for (const opt of catSelect.options) {
      opt.textContent = opt.value ? categoryLabel(opt.value) : d.categoryAll;
    }
  }
  const verdictSelect = document.getElementById("filter-verdict");
  if (verdictSelect) {
    verdictSelect.setAttribute("aria-label", d.verdictAria);
    for (const opt of verdictSelect.options) {
      opt.textContent = opt.value ? d.verdict[opt.value] || opt.value : d.verdictAll;
    }
  }
}

function initLanguage() {
  applyLanguage();
  const button = document.getElementById("lang-button");
  if (!button) return;
  button.addEventListener("click", () => {
    lang = lang === "en" ? "ja" : "en";
    try {
      localStorage.setItem("tool-trove-lang", lang);
    } catch (e) {}
    applyLanguage();
    if (allTools.length) {
      render();
    } else if (loadFailed) {
      document.getElementById("status-msg").textContent = t().loadFailed;
    }
  });
}

// 英語版フォールバック（DBの *_en カラムが未追加・未入力の間も英語表示できるように）
// DB側の正本は add_english_columns.sql。カラムが入ればそちらを優先する。
const CATEGORY_EN = {
  "3D再構成・点群": "3D Reconstruction & Point Clouds",
  "3D生成AI": "3D Generative AI",
  "CAE（流体・熱・構造）": "CAE (Fluids, Thermal & Structural)",
  "OCR・文書AI": "OCR & Document AI",
  "RPA・業務自動化": "RPA & Workflow Automation",
  "SLAM・自己位置推定": "SLAM & Localization",
  "アノテーション・推論基盤": "Annotation & Inference",
  "シーン基盤・デジタルツイン": "Scene Foundation & Digital Twins",
  "メッシュ修復・最適化": "Mesh Repair & Optimization",
  "モデリング・編集": "Modeling & Editing",
  "リギング・アニメーション": "Rigging & Animation",
  "ロボットシミュレーション": "Robot Simulation",
  "ロボット制御・ヒューマノイド": "Robot Control & Humanoids",
  "ローカルLLM・AI基盤": "Local LLMs & AI Infrastructure",
  "世界モデル・動画生成": "World Models & Video Generation",
  "人体モデリング": "Human Body Modeling",
  "強化学習": "Reinforcement Learning",
  "最適化・経路計画": "Optimization & Path Planning",
  "物理エンジン": "Physics Engines",
  "画像認識・セグメンテーション": "Vision & Segmentation",
  "自動テスト": "Automated Testing",
  "音声AI": "Speech AI"
};
const TOOL_EN = {
  "Activepieces": {
    "license_en": "MIT (core)",
    "summary_en": "A Zapier alternative for workflow automation. Visually build integrations across 280+ services, self-hostable, with AI agent (MCP) support.",
    "notes_en": "Enterprise features (under packages/ee) are under a separate commercial license. The core and integration pieces are MIT."
  },
  "AniGen": {
    "license_en": "MIT (core code)",
    "summary_en": "VAST's all-in-one generation model. Generates shape, skeleton, and skin weights simultaneously from a single photo, producing a ready-to-animate asset.",
    "notes_en": "The bundled extensions/CUBVH derives from NVIDIA instant-ngp and is non-commercial / research-only. The core code is MIT, but isolate the inference parts and verify before use in a commercial pipeline. Requires an NVIDIA GPU with 18GB+ VRAM."
  },
  "AutoHotkey": {
    "summary_en": "The classic Windows macro and automation scripting language for hotkeys, key sending, window operations, and more.",
    "notes_en": "Windows only; v2 is current. Ideal for small automations; larger operations suit RPA tools better."
  },
  "COLMAP": {
    "summary_en": "The go-to photogrammetry pipeline. Reconstructs camera poses, point clouds, and meshes from photo sets with SfM + MVS. Includes a GUI, CLI, and Python bindings (pycolmap).",
    "notes_en": "The core is new BSD. COPYING notes that build-time dependency libraries can affect the license of the combined work."
  },
  "CVAT": {
    "summary_en": "The go-to web tool for image and video annotation, with auto-labeling assistance, team workflows, and dataset management.",
    "notes_en": "A base for building visual-inspection datasets. Self-hostable."
  },
  "CalculiX": {
    "summary_en": "An FEM solver for structural and thermal analysis. Uses Abaqus-compatible input and handles static analysis, heat conduction, thermal stress, and more.",
    "notes_en": "An easy entry point for thermal simulation. Often paired with the PrePoMax GUI."
  },
  "Docling": {
    "summary_en": "IBM's document conversion library. Converts PDFs and similar files into structured Markdown / JSON ready for RAG ingestion.",
    "notes_en": "Directly fits the ingestion step of an internal RAG system; preserves tables and heading structure well."
  },
  "Elmer FEM": {
    "summary_en": "A multiphysics FEM package from CSC Finland, capable of coupled fluid, thermal, structural, and electromagnetic analysis.",
    "notes_en": "Strong for coupled problems such as thermal-electromagnetic analysis. Licenses vary by module, so check the scope of use."
  },
  "FEniCSx": {
    "summary_en": "An FEM platform (DOLFINx) for describing and solving PDEs in Python. Heat conduction, fluid, and structural problems can be written close to the mathematical form.",
    "notes_en": "For research and prototyping; good for verifying custom solvers and coupled problems."
  },
  "FreeCAD": {
    "summary_en": "Open-source parametric 3D CAD. Its FEM workbench (CalculiX) and CFD workbench (OpenFOAM) cover analysis in one workflow.",
    "notes_en": "The core of a free modeling-to-analysis workflow. Automatable with Python macros."
  },
  "Hunyuan3D": {
    "license_en": "Proprietary community license",
    "summary_en": "Tencent's image-to-3D generation model. Open-weight but not OSS, so recorded here as out of scope.",
    "notes_en": "The license excludes the EU, UK, and South Korea, and requires a separate license above 1 million monthly users. Not counted as clean OSS."
  },
  "Label Studio": {
    "summary_en": "A general-purpose annotation platform for images, audio, text, and more, with ML-assisted labeling and review workflows.",
    "notes_en": "Useful for data preparation beyond computer vision."
  },
  "Meshroom": {
    "summary_en": "AliceVision's photogrammetry software, with a node-based UI that automatically builds 3D meshes from photo sets.",
    "notes_en": "An alternative to COLMAP for photogrammetry; lets you try reconstruction pipelines in a GUI."
  },
  "Nerfstudio": {
    "summary_en": "A unified development platform for NeRF and 3D Gaussian Splatting. Learns a radiance field from captured data for photorealistic novel-view rendering.",
    "notes_en": "An entry point for practical NeRF work. Pairs with COLMAP for digital twins of sites and equipment."
  },
  "Node-RED": {
    "summary_en": "A flow-based automation and integration tool. Wire nodes together to build API integrations and IoT processing; a good fit for factory data integration.",
    "notes_en": "Originally from IBM, now under the OpenJS Foundation. More of an integration/automation platform than business RPA."
  },
  "ONNX Runtime": {
    "summary_en": "A cross-platform inference runtime for ONNX-format models, running fast inference on CPU, GPU, and edge devices.",
    "notes_en": "The standard route for distributing inference separately from the training environment; also bridges to TensorRT and similar."
  },
  "ORB-SLAM3": {
    "summary_en": "The reference feature-based Visual SLAM implementation, supporting monocular/stereo/RGB-D plus IMU fusion (Visual-Inertial).",
    "notes_en": "GPL-3.0, so mind license inheritance when embedding or distributing."
  },
  "Open3D": {
    "summary_en": "A library for point cloud, mesh, and RGB-D data processing (C++ / Python), covering registration (ICP), segmentation, surface reconstruction, and visualization.",
    "notes_en": "A solid base for factory point-cloud inspection and scan-data preprocessing."
  },
  "OpenFOAM": {
    "summary_en": "The flagship OSS CFD (computational fluid dynamics) toolkit, with solvers and mesh generation covering aerodynamics, thermo-fluids, combustion, and multiphase flow.",
    "notes_en": "The core is GPL; rights to outputs (results and case files) belong to the user. This is the Foundation edition, separate from the commercial ESI-line OpenFOAM."
  },
  "OpenRPA": {
    "summary_en": "A full-featured open-source RPA for Windows, with a drag-and-drop workflow designer and recorder, integrating with the OpenFlow management platform.",
    "notes_en": "MPL-2.0 (weak copyleft): distributing modifications to core files requires publishing them. Windows only."
  },
  "OpenUSD": {
    "summary_en": "Pixar's scene-description foundation: a format for composing and sharing large-scale 3D scenes, and the base of Omniverse / Isaac Sim. The de facto standard for digital-twin scene sharing.",
    "notes_en": "Specification standardization is underway at AOUSD (Alliance for OpenUSD)."
  },
  "PaddleOCR": {
    "summary_en": "Baidu's OCR toolkit. Beyond text detection and recognition, PP-Structure handles layout analysis and document structuring. Japanese models available.",
    "notes_en": "A strong candidate for practical OCR, especially structuring forms that contain tables."
  },
  "PyTorch3D": {
    "summary_en": "Meta's 3D deep-learning library. Handles mesh and point-cloud I/O, differentiable rendering, and 3D operations on top of PyTorch.",
    "notes_en": "A base for 3D generation/reconstruction research implementations and loss design."
  },
  "RPA Framework": {
    "summary_en": "A collection of Python RPA libraries (rpaframework) running on Robot Framework, covering browsers, Excel, PDF, desktop operations, and more.",
    "notes_en": "Led by Robocorp. You provide your own execution environment."
  },
  "RTAB-Map": {
    "summary_en": "An RGB-D / LiDAR SLAM library that builds large-scale maps with appearance-based loop closure. ROS 2 integration available.",
    "notes_en": "A practical, commercially clean SLAM candidate for autonomous mobile robot localization."
  },
  "SAM 3D Objects": {
    "license_en": "SAM License (proprietary)",
    "summary_en": "Meta's image-to-3D reconstruction model (released 2025-11-19 alongside SAM 3). Estimates an object's shape, texture, and pose from a single photo to create a 3D asset. A human-body version, SAM 3D Body, was released at the same time.",
    "notes_en": "Commercial use is royalty-free but under a proprietary license. Weights are gated behind an access request on Hugging Face."
  },
  "SU2": {
    "summary_en": "A CFD suite from Stanford, strong in aerospace aerodynamics and equipped with adjoint-based shape optimization.",
    "notes_en": "Its strength is running aerodynamics and optimization in one loop. Python wrapper available."
  },
  "SikuliX": {
    "summary_en": "An automation tool that drives GUIs via screen image recognition. Even legacy apps without APIs can be operated using screenshots of buttons and other elements.",
    "notes_en": "Fragile under resolution or theme changes, so prefer element-based approaches where available."
  },
  "TRELLIS.2": {
    "summary_en": "Microsoft's image-to-3D generation model (4B). Generates a PBR-textured mesh (GLB) from a single photo. Code and weights are MIT, with no restrictions on outputs.",
    "notes_en": "Some rendering dependencies reportedly carry non-commercial terms — check dependencies before embedding in a product. Assumes Linux and a large amount of VRAM."
  },
  "TagUI": {
    "summary_en": "A CLI-based RPA tool from AI Singapore. Automates web and desktop tasks in a plain, near-natural-language syntax, with Python integration.",
    "notes_en": "Supports Windows/Mac/Linux. Documentation in Japanese is scarce."
  },
  "Tesseract OCR": {
    "summary_en": "The classic OCR engine. Supports 100+ languages, including Japanese.",
    "notes_en": "A base for reading nameplates and forms. Accuracy depends on preprocessing and training data."
  },
  "gsplat": {
    "summary_en": "A CUDA rasterizer and training library for 3D Gaussian Splatting, from the Nerfstudio project.",
    "notes_en": "Unlike the original 3DGS implementation (non-commercial license), this is Apache 2.0 and commercial-friendly — the top pick for commercial 3DGS."
  },
  "pywinauto": {
    "summary_en": "A Python library for operating Windows GUI apps. Targets elements via UI Automation for desktop app automation and testing.",
    "notes_en": "Windows only. Element-detection stability depends on the target app's UI implementation."
  },
  "AnythingLLM": {
    "summary_en": "A fully local RAG chat workspace. Ingest documents and chat per workspace, integrating with Ollama and similar — good for prototyping internal RAG.",
    "notes_en": "Bundles an embedded vector DB (LanceDB). Desktop and Docker editions available."
  },
  "Blender": {
    "summary_en": "An integrated DCC for modeling, rig fixes, animation, and rendering — for hand-finishing the 'first draft' from auto-rigging and animating with Rigify.",
    "notes_en": "The app is GPL, but rights to outputs made with Blender (models, images, .blend files) belong to the creator and can be used commercially. Published Python scripts need a GPL-compatible license."
  },
  "ComfyUI": {
    "summary_en": "A node-based image-generation UI for Stable Diffusion-family models. Workflows can be built and reused; the standard choice for local image generation.",
    "notes_en": "GPL-3.0, so take care when embedding and distributing. Model (checkpoint) licenses need separate checks."
  },
  "Crocoddyl": {
    "summary_en": "A trajectory-optimization library for articulated robots, used to generate motion for humanoid and quadruped walking and whole-body control.",
    "notes_en": "Assumes Pinocchio. Research-leaning, with a fairly high adoption hurdle."
  },
  "Diffusers": {
    "summary_en": "Hugging Face's diffusion-model library: the base for inference and training of image and video generation models.",
    "notes_en": "The execution base for Stable Diffusion-family models, Wan, and similar; also used under the hood of ComfyUI."
  },
  "GPT4All": {
    "summary_en": "A desktop app for running local LLMs, with easy local chat over ingested documents (LocalDocs).",
    "notes_en": "Note that licenses differ per model."
  },
  "Gazebo": {
    "summary_en": "A robot simulator from the Open Robotics ecosystem with physics, rendering, and sensor models; the standard for ROS 2 integration. For validating factory and mobile robots.",
    "notes_en": "The current line is gz-sim (Harmonic and other release series). Gazebo Classic reached EOL in January 2025."
  },
  "Isaac Lab": {
    "summary_en": "NVIDIA's robot-learning framework. Unifies reinforcement learning, imitation learning, and motion-planning workflows on Isaac Sim, with sensor simulation for RTX cameras, LiDAR, and more.",
    "notes_en": "The framework itself is BSD-3 (partly Apache-2.0). The underlying Isaac Sim license varies by version, so check the terms of the version you use."
  },
  "LangChain": {
    "summary_en": "An LLM application development framework with building blocks for RAG, agents, and tool calling, used together with Ollama, vector DBs, and more.",
    "notes_en": "The abstraction is thick; for small scale, calling APIs directly can be simpler."
  },
  "LeRobot": {
    "summary_en": "Hugging Face's robot-learning framework. Handles imitation/RL datasets and policies, with support expanding from low-cost arms to humanoids.",
    "notes_en": "Supported hardware is growing; includes mechanisms for real-robot data collection."
  },
  "LocalAI": {
    "summary_en": "A server providing an OpenAI-compatible API locally. Handles LLMs, image generation, and speech through one API, making existing OpenAI-targeted code easy to swap over.",
    "notes_en": "Model licenses need checking per backend."
  },
  "Make-It-Animatable": {
    "license_en": "MIT (code)",
    "summary_en": "Automatic rigging that predicts skeleton, skin weights, and pose from a character mesh in one pass (CVPR 2025). Generates a Mixamo-compatible skeleton quickly, ready for motion retargeting — good for boning humanoid meshes from photo-to-3D generation.",
    "notes_en": "The code is labeled MIT, but the distributed weights reportedly have inconsistent license labeling — check the repository's actual LICENSE before commercial use. Humanoid (biped) only; quadrupeds and the like are UniRig's territory."
  },
  "Manifold": {
    "summary_en": "A geometry kernel that guarantees manifold output. Boolean operations and repair always yield a hole-free, valid solid mesh. Python bindings available as manifold3d.",
    "notes_en": "By a former Google developer and adopted under the hood of OpenSCAD. Its selling points are robust manifold output even from broken input, and a clean license."
  },
  "MeshLab": {
    "summary_en": "The classic mesh-processing GUI. Repairs broken meshes from scans or generative AI with hundreds of filters: hole filling, non-manifold fixes, normal correction, simplification, and more. The Python version, PyMeshLab, can batch-automate the same operations.",
    "notes_en": "Both the app and PyMeshLab are GPL-3.0 (as with Blender, rights to the repaired model itself belong to its creator). The first candidate for post-processing meshes generated by TRELLIS.2 and similar."
  },
  "MoveIt 2": {
    "summary_en": "A robot-arm motion-planning framework for ROS 2: the base for inverse kinematics, path planning, collision avoidance, and pick-and-place.",
    "notes_en": "Supports a wide range of arms (UR, Franka, etc.). Used together with pre-deployment simulation validation."
  },
  "NVIDIA Cosmos": {
    "license_en": "Models: NVIDIA Open Model License / Code: Apache-2.0",
    "summary_en": "NVIDIA's world foundation model family: Predict (generates future world states), Transfer (conditional video transformation), and Reason (physical-reasoning VLM), used to generate synthetic data for robots and autonomous driving.",
    "notes_en": "Models are commercial-usable but with conditions such as 'Built on NVIDIA Cosmos' attribution; disabling guardrails voids the license. The core of synthetic-data pipelines combined with Isaac Sim."
  },
  "Ollama": {
    "summary_en": "The standard local LLM runner. Fetching and running models takes a single command, and it also provides an OpenAI-compatible API. Windows/Mac/Linux supported.",
    "notes_en": "Model licenses are separate (Llama and others follow each model's community license)."
  },
  "Pinocchio": {
    "summary_en": "A rigid-body dynamics library computing forward/inverse dynamics and Jacobians fast — the base for humanoid and legged-robot control and planning.",
    "notes_en": "From French research institutes. Often combined with Crocoddyl (trajectory optimization)."
  },
  "PyMeshFix": {
    "license_en": "GPL-3.0 / commercial license available separately (dual)",
    "summary_en": "A Python wrapper for MeshFix. Automatically removes holes, self-intersections, and singularities to repair a mesh into a single watertight triangle mesh — the standard for automated repair in a few lines of code.",
    "notes_en": "The original MeshFix is dual-licensed with GPL-3.0; embedding it in commercial software requires a license agreement with IMATI-GE/CNR. Treatment differs between standalone use and embedding."
  },
  "Qdrant": {
    "summary_en": "A vector database that runs locally via Docker or a binary, used as the search base for RAG. Filtered similarity search is fast.",
    "notes_en": "For embedded use, Chroma (Apache-2.0) is another candidate."
  },
  "ROS 2": {
    "summary_en": "The standard robot-development middleware and de facto standard base for sensors, control, and communication, from arms and mobile robots to humanoids.",
    "notes_en": "Mind support periods for distributions (Jazzy, etc.). The core is Apache-2.0 with some BSD mixed in."
  },
  "Transformers": {
    "summary_en": "Hugging Face's model library. Loads LLM, vision, and speech models through a unified API for inference and training — the foundation of local AI development.",
    "notes_en": "Check each model hub model's license individually."
  },
  "Trimesh": {
    "summary_en": "A Python mesh-processing library for loading, validation, conversion, Boolean operations, cross-sections, and more via scripts.",
    "notes_en": "For post-processing and automated checks of generated or reconstructed meshes."
  },
  "UniRig": {
    "summary_en": "Automatic rigging from VAST (Tripo) and Tsinghua University. Predicts a skeleton and skin weights from a mesh and exports FBX / GLB. Trained on VRoid-style data, so it pairs well with humanoid models.",
    "notes_en": "Code and weights are both MIT. Requires a CUDA GPU with 8GB+ VRAM. A successor, SkinTokens (also MIT), is also available."
  },
  "Unitree SDK2": {
    "summary_en": "Unitree's official SDK for controlling its humanoids (G1/H1) and quadrupeds, with ROS 2 integration — the entry point for widely adopted research platforms.",
    "notes_en": "Unitree hardware only. Safety must be ensured on the operations side."
  },
  "Wan 2.2": {
    "summary_en": "Alibaba's video generation model, generating video from text/images with an MoE architecture balancing quality and efficiency.",
    "notes_en": "Code and weights are both Apache 2.0 and commercially clean — a leading candidate for local video generation."
  },
  "Webots": {
    "summary_en": "Cyberbotics' robot simulator. Lightweight to adopt and covers modeling through control-program validation for robots, vehicles, and mechanical systems. ROS 2 integration available.",
    "notes_en": "Open-sourced under Apache-2.0 in 2018. An easy entry point for education and prototyping."
  },
  "fTetWild": {
    "summary_en": "A robust mesher that generates tetrahedral meshes even from broken surface meshes. Uses a winding-number filter to determine inside/outside, returning analysis-ready volume meshes from input with self-intersections or missing faces.",
    "notes_en": "Rather than fixing the surface itself, it sidesteps the problem via volume meshing — a last resort for FEM analysis and physics simulation. Python wrapper pytetwild available."
  },
  "faster-whisper": {
    "summary_en": "A fast implementation of OpenAI Whisper (CTranslate2) for local speech transcription with low memory use. Whisper itself is also MIT.",
    "notes_en": "Model weights are under Whisper's MIT license. GPU use assumes CUDA."
  },
  "llama.cpp": {
    "summary_en": "An inference engine that runs LLMs in GGUF format on CPU/GPU. Quantization lets it run in little memory, and it underpins many local LLM tools.",
    "notes_en": "Supports the GGUF format; model conversion tools are included."
  },
  "ros2_control": {
    "summary_en": "The ROS 2 control framework. Handles real hardware and controllers (position, velocity, force) uniformly, so simulation and real robots run in the same configuration.",
    "notes_en": "The standard setup combines it with MoveIt and Gazebo."
  },
  "vLLM": {
    "summary_en": "A high-speed LLM serving engine. PagedAttention gives high throughput, suiting internal APIs serving multiple users.",
    "notes_en": "Assumes a GPU; more server-oriented than for trying out on a personal PC."
  },
  "Appium": {
    "summary_en": "E2E automation for mobile apps and Windows desktop apps, WebDriver-compatible, supporting both real devices and simulators.",
    "notes_en": "Windows apps go through the WinAppDriver driver."
  },
  "CasADi": {
    "summary_en": "A modeling foundation for numerical optimization and optimal control. Automatic differentiation plus NLP solver integration let you build model predictive control (MPC).",
    "notes_en": "For research and prototyping of optimal control for robots and plants."
  },
  "Depth Anything 3": {
    "license_en": "Apache-2.0 (some models are CC BY-NC 4.0)",
    "summary_en": "ByteDance Seed's monocular depth estimation model. Estimates depth and camera poses from single or multiple images, serving as a starting point for 3D reconstruction.",
    "notes_en": "Small / Base / Metric-Large / Mono-Large are Apache 2.0. Large / Giant / Nested are CC BY-NC 4.0 (non-commercial) — choose an Apache tier for commercial use."
  },
  "Grounding DINO": {
    "summary_en": "An open-vocabulary detection model that finds objects described in text within an image; the base of Grounded SAM pipelines combined with SAM.",
    "notes_en": "Detects even untrained categories from a sentence, making it resilient to added inspection targets and condition changes."
  },
  "Gymnasium": {
    "summary_en": "The standard reinforcement-learning environment API (successor to OpenAI Gym, maintained by the Farama Foundation), unifying environment interfaces.",
    "notes_en": "Prerequisite knowledge for combining with Isaac Lab and similar."
  },
  "MB-Lab": {
    "license_en": "GPL-3.0 (code) / AGPL-3.0 (data)",
    "summary_en": "A full-featured human generator for Blender (formerly ManuelBastioniLAB) with rich photoreal-leaning body/face parameters, generating rigs and facial expressions too.",
    "notes_en": "Generated models themselves become AGPL-3.0 (the base data's AGPL propagates). Commercial use is possible, but it does not suit closed distribution of models. 2D rendered images and video are exempt and free to use."
  },
  "MPFB": {
    "license_en": "GPL-3.0 (app) * assets & outputs are CC0",
    "summary_en": "An add-on (MPFB2) that brings MakeHuman into Blender. Generates humans parametrically in Blender with rigs for game engines and the like, ready to animate — the main line for Blender users.",
    "notes_en": "Bundled assets are CC0 and no rights are claimed over output models (stated in the official LICENSE). The AGPL condition on automated bulk export found in standalone MakeHuman does not apply to MPFB."
  },
  "Maestro": {
    "summary_en": "A tool for writing mobile and web E2E tests in YAML, with light setup and plain syntax that is easy to adopt.",
    "notes_en": "Supports iOS and Android. Weak at complex conditional branching."
  },
  "MakeHuman": {
    "license_en": "AGPL-3.0 (app) * output models are CC0",
    "summary_en": "The classic generator for realistic human models, adjusting build, face, age, and more with sliders. Exports rigged models to FBX/OBJ and similar, ready for animation.",
    "notes_en": "Core assets and exported models are CC0: commercial use and sale are fine with no attribution required. The app code is AGPL-3.0, so just note that AGPL applies if you embed the app itself as a server or library."
  },
  "MediaPipe": {
    "summary_en": "Google's on-device ML pipeline foundation, running face/hand/full-body landmark detection, object detection, and more fast on phones and edge devices. Python / JS / Android / iOS supported.",
    "notes_en": "A base for worker posture monitoring and gesture input. Swap models via MediaPipe Tasks."
  },
  "MuJoCo": {
    "summary_en": "Google DeepMind's general-purpose physics engine, strong at contact-rich robot motion and biomechanics simulation and the standard base for RL research. MJX enables GPU parallelization.",
    "notes_en": "C API plus Python bindings. Open-sourced under Apache-2.0 in 2022."
  },
  "Newton": {
    "summary_en": "A GPU physics engine from the Linux Foundation (started by NVIDIA, Google DeepMind, and Disney Research). Built on NVIDIA Warp, integrates MuJoCo Warp, and supports OpenUSD.",
    "notes_en": "Still in beta with an unstable API; positioned as a long-term front-runner to watch."
  },
  "OMPL": {
    "summary_en": "A sampling-based motion-planning library with RRT and other path-search algorithms; the planning-engine base under MoveIt.",
    "notes_en": "For path planning of robot arms and mobile robots; also used via ROS 2 / MoveIt."
  },
  "OR-Tools": {
    "summary_en": "Google's combinatorial optimization library, solving vehicle routing (VRP), process scheduling, staff assignment, and linear/integer programming.",
    "notes_en": "The first candidate for process and route optimization. Usable from Python."
  },
  "Optuna": {
    "summary_en": "A hyperparameter optimization framework from Preferred Networks that automates search with Bayesian optimization.",
    "notes_en": "Beyond ML tuning, it also applies to optimizing design parameters and simulation conditions."
  },
  "Piper": {
    "summary_en": "Fast local text-to-speech (TTS), lightweight enough to run on edge devices.",
    "notes_en": "For localizing announcement voices and read-aloud. Japanese voice model quality needs checking."
  },
  "Playwright": {
    "summary_en": "Microsoft's browser E2E test automation for Chromium/Firefox/WebKit, with powerful auto-waiting and a trace viewer — the current standard choice. Python/.NET/Java/JS supported.",
    "notes_en": "The recording feature (codegen) makes starting tests easy."
  },
  "Pyomo": {
    "summary_en": "A Python mathematical-optimization modeling language. Describe linear/integer/nonlinear programs close to mathematical form and pass them to various solvers.",
    "notes_en": "For modeling production plans and process allocation; use alongside OR-Tools as appropriate."
  },
  "Robot Framework": {
    "summary_en": "A keyword-driven test automation framework. Tests are written in table form and combined with Selenium or Playwright libraries; also the base of RPA Framework.",
    "notes_en": "Its strength is a format readable even by non-engineers."
  },
  "SAM 2": {
    "summary_en": "Prompt-based segmentation for images and video: cut out targets specified by clicks or boxes, and track them in video.",
    "notes_en": "Code and weights are both Apache 2.0 and commercially clean; easy to use for annotation and visual-inspection preprocessing."
  },
  "SAM 3": {
    "license_en": "SAM License (proprietary)",
    "summary_en": "Meta's third-generation segmentation foundation model. Specify a concept with text or example boxes and it detects, segments, and tracks all matching objects in images and video (Promptable Concept Segmentation).",
    "notes_en": "Moved from Apache 2.0 (up to SAM 2) to a proprietary license; commercial use allowed. A faster SAM 3.1 was released in 2026-03."
  },
  "Selenium": {
    "summary_en": "The WebDriver-standard browser automation library, with the largest track record and information base; strong where existing assets or Grid-based distributed execution exist.",
    "notes_en": "For new projects, Playwright is often easier to write."
  },
  "Stable-Baselines3": {
    "summary_en": "A collection of PyTorch reinforcement-learning algorithm implementations, providing PPO, SAC, TD3, and more with reliable implementations.",
    "notes_en": "The standard for RL prototyping and comparative validation."
  },
  "Testcontainers": {
    "summary_en": "A library that automatically spins Docker containers (DBs, etc.) up and down for tests, improving integration-test environment reproducibility.",
    "notes_en": "Mind Docker Desktop's commercial license terms (an execution-environment issue)."
  },
  "Ultralytics YOLO": {
    "summary_en": "The practical standard framework for object detection, segmentation, and pose estimation, covering training through inference and export to ONNX and similar.",
    "notes_en": "The core is AGPL-3.0; embedding it in a closed commercial product typically requires a separate Ultralytics commercial license."
  },
  "Whisper": {
    "summary_en": "OpenAI's speech recognition model with multilingual support and high transcription accuracy.",
    "notes_en": "Code and weights are both MIT and commercially clean — the baseline for local transcription. See faster-whisper for the fast version."
  },
  "k6": {
    "summary_en": "Grafana's load-testing tool: write scenarios in JavaScript and run them fast from the CLI.",
    "notes_en": "AGPL-3.0. Internal use is unlikely to be an issue, but take care with modified external provision."
  },
  "pytest": {
    "summary_en": "The standard Python test framework, with rich fixtures and plugins, widely used from unit tests to API tests.",
    "notes_en": "Plugin choices (pytest-playwright, etc.) extend it to E2E."
  }
};

// カラーパレット（Color Hunt の人気パレットから選定、現行・他サイト使用分は除外）
// colors: パレット本来の4色（ストライプ表示用、比重 41/26/18/15）
// vars:   役割（メイン/サブ/ライト/アクセント）と、パレットから導出した
//         背景・面・文字色。暗いパレットは暗背景＋明文字、明るいパレットは
//         明背景＋暗文字になるよう各パレットごとに定義する。
//         端末のダーク/ライトモードでは切り替えず、常にパレットどおり
//         表示する（2026-11-23 Gomi指示）。
const PALETTES = [
  {
    name: "Forest Teal",
    colors: ["#557B83", "#39AEA9", "#A2D5AB", "#E5EFC1"],
    vars: {
      main: "#557B83", sub: "#39AEA9", light: "#A2D5AB", accent: "#E5EFC1",
      accentText: "#2F7D5B",
      bg: "#F4F8EC", surface: "#FFFFFF", surfaceMuted: "#E9F2DC",
      text: "#2E4A4F", muted: "#5F7A72", border: "#D5E2C4",
      onMain: "#FFFFFF", headerSub: "#DDEEDD",
    
    },
  },
  {
    name: "Vivid Pop",
    colors: ["#3EC1D3", "#F6F7D7", "#FF9A00", "#FF165D"],
    vars: {
      main: "#FF165D", sub: "#3EC1D3", light: "#F6F7D7", accent: "#FF9A00",
      accentText: "#B96A00",
      bg: "#FDFBEF", surface: "#FFFFFF", surfaceMuted: "#F6F7D7",
      text: "#3D3138", muted: "#7A6F72", border: "#EDE8C8",
      onMain: "#FFFFFF", headerSub: "#FFD9E4",
    
    },
  },
  {
    name: "Navy Sailor",
    colors: ["#01204E", "#028391", "#F6DCAC", "#FF7B25"],
    vars: {
      main: "#01204E", sub: "#028391", light: "#F6DCAC", accent: "#FF7B25",
      accentText: "#C75B12",
      bg: "#FBF3E2", surface: "#FFFFFF", surfaceMuted: "#F6E7CB",
      text: "#01204E", muted: "#5A6B84", border: "#EAD9B8",
      onMain: "#FFFFFF", headerSub: "#C9D6E8",
    
    },
  },
  {
    name: "Neon Night",
    colors: ["#252A34", "#08D9D6", "#FF2E63", "#EAEAEA"],
    vars: {
      main: "#252A34", sub: "#08D9D6", light: "#EAEAEA", accent: "#FF2E63",
      accentText: "#FF5C86",
      bg: "#171A21", surface: "#232830", surfaceMuted: "#2C313B",
      text: "#EAEAEA", muted: "#9AA3B2", border: "#3A4150",
      onMain: "#EAEAEA", headerSub: "#B8C4CE",
    },
  },
  {
    name: "Sunset Dusk",
    colors: ["#355C7D", "#6C5B7B", "#C06C84", "#F67280"],
    vars: {
      main: "#355C7D", sub: "#6C5B7B", light: "#C06C84", accent: "#F67280",
      accentText: "#C24356",
      bg: "#FBF1F2", surface: "#FFFFFF", surfaceMuted: "#F6E3E7",
      text: "#2E4258", muted: "#77687E", border: "#EBCFD6",
      onMain: "#FFFFFF", headerSub: "#D8C9D9",
    
    },
  },
  {
    name: "Crimson Dark",
    colors: ["#2B2E4A", "#E84545", "#903749", "#53354A"],
    vars: {
      main: "#2B2E4A", sub: "#E84545", light: "#53354A", accent: "#903749",
      accentText: "#E87A90",
      bg: "#1D1F30", surface: "#2B2E4A", surfaceMuted: "#353A5C",
      text: "#EDEDF2", muted: "#A3A7C0", border: "#454A6E",
      onMain: "#FFFFFF", headerSub: "#B9BCD6",
    },
  },
  {
    name: "Coffee Roast",
    colors: ["#EAC696", "#C8AE7D", "#765827", "#65451F"],
    vars: {
      main: "#65451F", sub: "#765827", light: "#EAC696", accent: "#C8AE7D",
      accentText: "#8A5A1E",
      bg: "#FAF3E7", surface: "#FFFFFF", surfaceMuted: "#F1E4CC",
      text: "#3E2C14", muted: "#7A6748", border: "#E4D3B0",
      onMain: "#FFFFFF", headerSub: "#E3D3B8",
    
    },
  },
  {
    name: "Pastel Dream",
    colors: ["#FFD5E5", "#FFFFDD", "#A0FFE6", "#81F5FF"],
    vars: {
      main: "#FFD5E5", sub: "#2E9E8B", light: "#FFFFDD", accent: "#81F5FF",
      accentText: "#C2437E",
      bg: "#FFFDF5", surface: "#FFFFFF", surfaceMuted: "#FDF6E3",
      text: "#4A3540", muted: "#8A7280", border: "#F3DCE6",
      onMain: "#5B3A4A", headerSub: "#7A5568",
    
    },
  },
  {
    name: "Earthy Olive",
    colors: ["#606C38", "#283618", "#DDA15E", "#BC6C25"],
    vars: {
      main: "#283618", sub: "#606C38", light: "#DDA15E", accent: "#BC6C25",
      accentText: "#A55A1D",
      bg: "#FAF4E6", surface: "#FFFFFF", surfaceMuted: "#F1E5CB",
      text: "#283618", muted: "#6B7256", border: "#E3D3AC",
      onMain: "#FFFFFF", headerSub: "#D8DCC3",
    
    },
  },
  {
    name: "Slate Ember",
    colors: ["#25343F", "#BFC9D1", "#EAEFEF", "#FF9B51"],
    vars: {
      main: "#25343F", sub: "#4E6E7E", light: "#EAEFEF", accent: "#FF9B51",
      accentText: "#C96A1E",
      bg: "#F4F7F7", surface: "#FFFFFF", surfaceMuted: "#E4EBEC",
      text: "#25343F", muted: "#66727B", border: "#D3DCDE",
      onMain: "#FFFFFF", headerSub: "#C3CED4",
    
    },
  },
];

const PALETTE_VAR_KEYS = {
  main: "--main",
  sub: "--sub",
  light: "--light",
  accent: "--accent",
  accentText: "--accent-text",
  bg: "--bg",
  surface: "--surface",
  surfaceMuted: "--surface-muted",
  text: "--text",
  muted: "--muted",
  border: "--border",
  onMain: "--on-main",
  headerSub: "--header-sub",
};


function applyPalette(palette) {
  const root = document.documentElement;
  for (const [key, cssVar] of Object.entries(PALETTE_VAR_KEYS)) {
    root.style.setProperty(cssVar, palette.vars[key]);
  }
  // ストライプはパレット本来の4色をそのまま使う
  const stripe = document.querySelectorAll(".palette-stripe > span");
  stripe.forEach((span, i) => {
    if (palette.colors[i]) span.style.background = palette.colors[i];
  });
}

// パレットの4色を 41/26/18/15 の比率で並べたバー（ヘッダーのストライプと同じ形式）を作る
function buildBar(palette) {
  const bar = el("span", "palette-bar");
  bar.setAttribute("aria-hidden", "true");
  for (const color of palette.colors) {
    const seg = document.createElement("span");
    seg.style.background = color;
    bar.appendChild(seg);
  }
  return bar;
}

function initPalette() {
  const button = document.getElementById("palette-button");
  const buttonSwatch = document.getElementById("palette-button-swatch");
  const buttonName = document.getElementById("palette-button-name");
  const menu = document.getElementById("palette-menu");

  function closeMenu() {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }
  function openMenu() {
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
  }

  // 選択は sessionStorage に保存し、その訪問中（アプリ内移動）は引き継ぐ
  function selectPalette(index) {
    try { sessionStorage.setItem('appPaletteIndex', String(index)); } catch (e) {}
    const palette = PALETTES[index];
    applyPalette(palette);
    [...buttonSwatch.children].forEach((seg, i) => {
      if (palette.colors[i]) seg.style.background = palette.colors[i];
    });
    buttonName.textContent = palette.name;
    [...menu.children].forEach((item, i) => {
      const selected = i === index;
      item.classList.toggle("is-selected", selected);
      item.setAttribute("aria-selected", String(selected));
    });
  }

  PALETTES.forEach((palette, i) => {
    const item = el("li", "palette-item");
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", "false");
    item.tabIndex = -1;
    const head = el("span", "palette-item-head");
    head.appendChild(el("span", "palette-item-name", palette.name));
    head.appendChild(el("span", "palette-check", "✓"));
    item.appendChild(head);
    item.appendChild(buildBar(palette));
    item.addEventListener("click", () => {
      selectPalette(i);
      closeMenu();
      button.focus();
    });
    menu.appendChild(item);
  });

  button.addEventListener("click", (e) => {
    e.stopPropagation();
    if (menu.hidden) openMenu();
    else closeMenu();
  });
  // メニュー内のクリックで外側クリック判定にならないようにする
  menu.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      closeMenu();
      button.focus();
    }
  });

  // ランダムに選び直すのはTOP画面のリロードと新規アクセスのときだけ。
  // アプリ内移動では sessionStorage の選択を引き継ぐ（このサイトは単一ページ＝常にTOP画面扱い）
  const navEntry = performance.getEntriesByType('navigation')[0];
  const navType = navEntry ? navEntry.type : 'navigate';
  const fromSameApp = !!document.referrer && document.referrer.startsWith(location.origin);
  let savedPalette = null;
  try { savedPalette = sessionStorage.getItem('appPaletteIndex'); } catch (e) {}
  if (navType === 'reload' || !fromSameApp) savedPalette = null;
  const savedIndex = savedPalette === null ? NaN : parseInt(savedPalette, 10);
  if (Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < PALETTES.length) {
    selectPalette(savedIndex);
  } else {
    selectPalette(Math.floor(Math.random() * PALETTES.length));
  }
}

let allTools = [];
const collapsedCategories = new Set();

async function fetchTools() {
  try {
    const res = await fetch("/api/tools");
    if (!res.ok) throw new Error("api " + res.status);
    return await res.json();
  } catch (e) {
    // フォールバック: config.json の Supabase REST を直接読む
    const cfgRes = await fetch("config.json");
    const cfg = await cfgRes.json();
    const url =
      cfg.supabase.url +
      "/rest/v1/tech_stack_tools?select=*&order=category.asc,id.asc";
    const res = await fetch(url, {
      headers: {
        apikey: cfg.supabase.key,
        authorization: "Bearer " + cfg.supabase.key,
        accept: "application/json",
      },
    });
    if (!res.ok) throw new Error("supabase " + res.status);
    return await res.json();
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function buildCard(tool) {
  const card = el("article", "card verdict-" + (tool.verdict || "ok"));
  card.dataset.tool = tool.name;

  const head = el("div", "card-head");
  head.appendChild(el("h3", "card-name", tool.name));
  const badge = el(
    "span",
    "badge badge-" + (tool.verdict || "ok"),
    t().verdict[tool.verdict] || tool.verdict || ""
  );
  head.appendChild(badge);
  card.appendChild(head);

  const meta = el("div", "card-meta");
  const license = toolText(tool, "license");
  if (license) meta.appendChild(el("span", null, t().license + ": " + license));
  meta.appendChild(
    el(
      "span",
      null,
      t().statusLabel +
        ": " +
        (t().status[tool.status] || tool.status || t().status.undecided)
    )
  );
  card.appendChild(meta);

  const summary = toolText(tool, "summary");
  const notes = toolText(tool, "notes");
  if (summary) card.appendChild(el("p", "card-summary", summary));
  if (notes) card.appendChild(el("p", "card-notes", notes));

  if (tool.url) {
    const a = el("a", "card-link", tool.url);
    a.href = tool.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    card.appendChild(a);
  }
  return card;
}

function currentFilters() {
  return {
    q: document.getElementById("search").value.trim().toLowerCase(),
    category: document.getElementById("filter-category").value,
    verdict: document.getElementById("filter-verdict").value,
  };
}

function matches(tool, f) {
  if (f.category && tool.category !== f.category) return false;
  if (f.verdict && tool.verdict !== f.verdict) return false;
  if (f.q) {
    const en = TOOL_EN[tool.name] || {};
    const hay = [
      tool.name,
      tool.category,
      tool.category_en || CATEGORY_EN[tool.category],
      tool.license,
      tool.license_en || en.license_en,
      tool.summary,
      tool.summary_en || en.summary_en,
      tool.notes,
      tool.notes_en || en.notes_en,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!hay.includes(f.q)) return false;
  }
  return true;
}

/* 地方（クラスタ）定義：似た技術の「街」（カテゴリ）を地方ごとにまとめ、
   探検マップでも本文でもこの順に並べる。未分類のカテゴリは最後の地方へ。 */
const CLUSTERS = [
  {
    name: "3D・ビジョン地方",
    categories: [
      "3D再構成・点群",
      "3D生成AI",
      "メッシュ修復・最適化",
      "モデリング・編集",
      "リギング・アニメーション",
      "人体モデリング",
      "シーン基盤・デジタルツイン",
      "画像認識・セグメンテーション",
    ],
  },
  {
    name: "ロボット・物理地方",
    categories: [
      "ロボットシミュレーション",
      "ロボット制御・ヒューマノイド",
      "物理エンジン",
      "SLAM・自己位置推定",
      "最適化・経路計画",
      "CAE（流体・熱・構造）",
    ],
  },
  {
    name: "AI・データ地方",
    categories: [
      "ローカルLLM・AI基盤",
      "世界モデル・動画生成",
      "強化学習",
      "アノテーション・推論基盤",
      "OCR・文書AI",
      "音声AI",
    ],
  },
  {
    name: "自動化・開発地方",
    categories: ["RPA・業務自動化", "自動テスト"],
  },
];
const OTHER_CLUSTER = "その他の地方";

/* 地方ラベルの風景アイコン */
const REGION_ICONS = {
  "3D・ビジョン地方":
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2 L19 12 H15.5 L20 18 H4 L8.5 12 H5 Z"/><rect x="10.8" y="18" width="2.4" height="4"/></svg>',
  "ロボット・物理地方":
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 21 V11 L8 14 V11 L14 14 V6 H17 V21 Z"/><rect x="18.2" y="3" width="2.6" height="5"/></svg>',
  "AI・データ地方":
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="9" height="17"/><rect x="15" y="9" width="6" height="12"/></svg>',
  "自動化・開発地方":
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 L22 11 H19 V21 H14 V15 H10 V21 H5 V11 H2 Z"/></svg>',
};
const REGION_ICON_DEFAULT =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 20 L9 7 L13 13 L15.5 9 L22 20 Z"/></svg>';

function orderedCategories(byCategory) {
  const out = [];
  const used = new Set();
  for (const cluster of CLUSTERS) {
    for (const category of cluster.categories) {
      if (byCategory.has(category)) {
        out.push({ cluster: cluster.name, category, tools: byCategory.get(category) });
        used.add(category);
      }
    }
  }
  for (const [category, tools] of byCategory) {
    if (!used.has(category)) out.push({ cluster: OTHER_CLUSTER, category, tools });
  }
  return out;
}

function render() {
  const f = currentFilters();
  const shown = allTools.filter((t) => matches(t, f));

  const groups = document.getElementById("groups");
  groups.innerHTML = "";

  const byCategory = new Map();
  for (const t of shown) {
    if (!byCategory.has(t.category)) byCategory.set(t.category, []);
    byCategory.get(t.category).push(t);
  }

  let lastCluster = null;
  for (const { cluster, category, tools } of orderedCategories(byCategory)) {
    if (cluster !== lastCluster) {
      lastCluster = cluster;
      const heading = el("div", "region-heading");
      heading.appendChild(el("span", "region-plate", clusterLabel(cluster)));
      heading.appendChild(el("span", "region-road"));
      groups.appendChild(heading);
    }
    const section = el("section", "cat-section");
    section.dataset.category = category;
    if (collapsedCategories.has(category)) section.classList.add("collapsed");
    const title = el("h2", "category-title");
    title.appendChild(el("span", "cat-chevron", "▾"));
    title.appendChild(document.createTextNode(categoryLabel(category)));
    title.appendChild(el("span", "cat-count", tools.length + t().countUnit));
    title.setAttribute("role", "button");
    title.setAttribute("tabindex", "0");
    title.setAttribute(
      "aria-expanded",
      collapsedCategories.has(category) ? "false" : "true"
    );
    const toggle = () => {
      const nowCollapsed = section.classList.toggle("collapsed");
      if (nowCollapsed) collapsedCategories.add(category);
      else collapsedCategories.delete(category);
      title.setAttribute("aria-expanded", nowCollapsed ? "false" : "true");
    };
    title.addEventListener("click", toggle);
    title.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        toggle();
      }
    });
    section.appendChild(title);
    const grid = el("div", "cards");
    for (const t of tools) grid.appendChild(buildCard(t));
    section.appendChild(grid);
    groups.appendChild(section);
  }

  const msg = document.getElementById("status-msg");
  if (shown.length === 0) {
    msg.textContent = t().noResults;
    msg.hidden = false;
  } else {
    msg.hidden = true;
  }

  buildToc(byCategory, shown);
}

/* ===== 探検マップ（遊び心のある目次） =====
   カテゴリを「エリア」として並べ、タップでそのエリアへジャンプ。
   スクロールに合わせて現在地のエリアが光る（スクロールスパイ）。
   「おまかせジャンプ」は表示中のツールから1件をランダムに選び、
   コンパスを回しながらそのカードへ飛んで点滅させる。 */
let lastShown = [];
let tocObserver = null;
let compassDeg = 0;

function findSection(category) {
  return document.querySelector(
    '.cat-section[data-category="' + CSS.escape(category) + '"]'
  );
}

function expandCategory(category) {
  if (!collapsedCategories.has(category)) return;
  collapsedCategories.delete(category);
  const section = findSection(category);
  if (section) {
    section.classList.remove("collapsed");
    const title = section.querySelector(".category-title");
    if (title) title.setAttribute("aria-expanded", "true");
  }
}

function jumpToCategory(category) {
  expandCategory(category);
  const section = findSection(category);
  if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
}

function buildToc(byCategory, shown) {
  lastShown = shown;
  const nav = document.getElementById("toc");
  const chips = document.getElementById("toc-chips");
  const sub = document.getElementById("toc-sub");
  if (!nav || !chips) return;
  nav.hidden = shown.length === 0;
  chips.innerHTML = "";

  const ordered = orderedCategories(byCategory);
  const clusterCount = new Set(ordered.map((o) => o.cluster)).size;
  sub.textContent = t().tocSub(clusterCount, ordered.length, shown.length);

  const chipByCategory = new Map();
  let lastCluster = null;
  let stop = 0;
  for (const { cluster, category, tools } of ordered) {
    if (cluster !== lastCluster) {
      lastCluster = cluster;
      const label = el("div", "toc-region-label");
      if (chipByCategory.size === 0 && stop === 0) label.classList.add("is-first");
      const labelText = el("span", "toc-region-label-text");
      const icon = el("span", "toc-region-icon");
      icon.innerHTML = REGION_ICONS[cluster] || REGION_ICON_DEFAULT;
      labelText.appendChild(icon);
      labelText.appendChild(document.createTextNode(clusterLabel(cluster)));
      label.appendChild(labelText);
      chips.appendChild(label);
    }
    stop += 1;
    const chip = el("button", "toc-chip");
    chip.type = "button";
    chip.appendChild(el("span", "toc-stop", String(stop)));
    chip.appendChild(el("span", "toc-chip-name", categoryLabel(category)));
    chip.appendChild(el("span", "toc-chip-count", String(tools.length)));
    chip.addEventListener("click", () => jumpToCategory(category));
    chips.appendChild(chip);
    chipByCategory.set(category, chip);
  }

  // 街と街を結ぶ道（SVG）をチップの背後に敷く
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "toc-road";
  svg.setAttribute("aria-hidden", "true");
  chips.prepend(svg);
  requestAnimationFrame(drawRoad);

  if (tocObserver) tocObserver.disconnect();
  tocObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cat = entry.target.dataset.category;
        for (const [c, chip] of chipByCategory) {
          chip.classList.toggle("is-here", c === cat);
        }
      }
    },
    { rootMargin: "-15% 0px -70% 0px" }
  );
  document
    .querySelectorAll(".cat-section[data-category]")
    .forEach((s) => tocObserver.observe(s));
}

/* 街（チップ）の中心を順番に結んで、道を描く */
function drawRoad() {
  const wrap = document.getElementById("toc-chips");
  const svg = document.getElementById("toc-road");
  if (!wrap || !svg) return;
  const chipEls = [...wrap.querySelectorAll(".toc-chip")];
  if (chipEls.length < 2) {
    svg.innerHTML = "";
    return;
  }
  const wr = wrap.getBoundingClientRect();
  const pts = chipEls.map((ch) => {
    const r = ch.getBoundingClientRect();
    return [r.left - wr.left + r.width / 2, r.top - wr.top + r.height / 2];
  });
  const d = pts
    .map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1))
    .join(" ");
  svg.setAttribute("viewBox", "0 0 " + wrap.offsetWidth + " " + wrap.offsetHeight);
  svg.innerHTML =
    '<path class="road-base" d="' + d + '"/><path class="road-line" d="' + d + '"/>';
}

function initToc() {
  const dice = document.getElementById("toc-dice");
  const hit = document.getElementById("toc-hit");
  const compass = document.getElementById("toc-compass");
  if (!dice) return;
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawRoad, 150);
  });
  dice.addEventListener("click", () => {
    if (lastShown.length === 0) return;
    const tool = lastShown[Math.floor(Math.random() * lastShown.length)];
    compassDeg += 360 + Math.floor(Math.random() * 360);
    if (compass) compass.style.transform = "rotate(" + compassDeg + "deg)";
    expandCategory(tool.category);
    const card = document.querySelector(
      '.card[data-tool="' + CSS.escape(tool.name) + '"]'
    );
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      card.classList.remove("toc-flash");
      void card.offsetWidth;
      card.classList.add("toc-flash");
      setTimeout(() => card.classList.remove("toc-flash"), 2000);
    }
    if (hit) {
      hit.textContent = t().landed(tool.name, categoryLabel(tool.category));
      hit.hidden = false;
    }
  });
}

function initSummary() {
  document.getElementById("count-total").textContent = allTools.length;
  document.getElementById("count-categories").textContent = new Set(
    allTools.map((t) => t.category)
  ).size;

  const catSelect = document.getElementById("filter-category");
  const categories = [...new Set(allTools.map((t) => t.category))];
  for (const c of categories) {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = categoryLabel(c);
    catSelect.appendChild(opt);
  }
}

async function init() {
  const msg = document.getElementById("status-msg");
  try {
    allTools = await fetchTools();
  } catch (e) {
    loadFailed = true;
    msg.textContent = t().loadFailed;
    msg.hidden = false;
    return;
  }
  initSummary();
  render();
  initToc();

  document.getElementById("search").addEventListener("input", render);
  document.getElementById("filter-category").addEventListener("change", render);
  document.getElementById("filter-verdict").addEventListener("change", render);
}

initPalette();
initLanguage();
init();
