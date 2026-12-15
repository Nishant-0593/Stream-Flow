

export interface LocalComment {
  id: string;
  videoId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  text: string;
  likes: number;
  createdAt: string;
}

export interface LocalVideo {
  id: string;
  title: string;
  description: string;
  category: string;
  userId: string;
  channelName: string;
  channelAvatar: string;
  subscriberCount: number;
  videoUrl: string;
  thumbnailUrl: string;
  duration: string;
  views: number;
  likes: number;
  likedByUser?: boolean;
  createdAt: string;
  comments: LocalComment[];
}

export interface LocalUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  password?: string;
  avatarUrl: string;
  subscriberCount: number;
  channelDescription: string;
  createdAt: string;
}

const STORAGE_KEYS = {
  VIDEOS: 'streamflow_videos',
  CURRENT_USER: 'streamflow_current_user',
  USERS: 'streamflow_users',
  SUBSCRIPTIONS: 'streamflow_subscriptions',
  INITIALIZED: 'streamflow_v1_init',
};


const DEFAULT_USERS: LocalUser[] = [
  {
    id: 'user_alex',
    username: 'alexcode',
    displayName: 'Alex Rivers',
    email: 'alex@example.com',
    password: 'password123',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 142000,
    channelDescription: 'Deep dives into modern web architecture, distributed systems, and scalable UI.',
    createdAt: '2025-01-15T10:00:00Z',
  },
  {
    id: 'user_sarah',
    username: 'sarahcreates',
    displayName: 'Sarah Chen',
    email: 'sarah@example.com',
    password: 'password123',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 89400,
    channelDescription: 'Cinematic 3D animation tutorials, Blender VFX tips, and digital storytelling.',
    createdAt: '2025-02-10T12:00:00Z',
  },
  {
    id: 'user_marcus',
    username: 'marcustech',
    displayName: 'Marcus Tech & AI',
    email: 'marcus@example.com',
    password: 'password123',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 310000,
    channelDescription: 'Hardware breakdowns, AI hardware acceleration, and the future of computation.',
    createdAt: '2024-11-20T08:00:00Z',
  },
];

const DEFAULT_VIDEOS: LocalVideo[] = [
  {
    id: 'vid_1',
    title: 'Building a High-Performance Video Streaming Platform from Scratch',
    description: 'In this comprehensive guide, we build a scalable HLS video platform with distributed transcoding, adaptive bitrate streaming, and responsive frontend architecture.',
    category: 'Coding',
    userId: 'user_alex',
    channelName: 'Alex Rivers',
    channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 142000,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    duration: '09:56',
    views: 48920,
    likes: 3410,
    likedByUser: false,
    createdAt: '2026-03-10T14:20:00Z',
    comments: [
      {
        id: 'c1',
        videoId: 'vid_1',
        userId: 'user_sarah',
        userName: 'Sarah Chen',
        userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
        text: 'This explanation of HLS segmenting and adaptive streaming is the clearest I have ever seen! Fantastic work.',
        likes: 42,
        createdAt: '2026-03-11T09:15:00Z',
      },
      {
        id: 'c2',
        videoId: 'vid_1',
        userId: 'user_marcus',
        userName: 'Marcus Tech & AI',
        userAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=120&auto=format&fit=crop&q=80',
        text: 'Love the distributed transcode queue pattern. Using Redis BullMQ with FFmpeg is definitely the industry standard way.',
        likes: 19,
        createdAt: '2026-03-12T16:40:00Z',
      },
    ],
  },
  {
    id: 'vid_2',
    title: 'Tears of Steel: Next-Gen Sci-Fi VFX Breakdown',
    description: 'Explore the visual effects, photorealistic rendering, and compositing pipeline used in creating complex sci-fi cinematic worlds.',
    category: 'Design',
    userId: 'user_sarah',
    channelName: 'Sarah Chen',
    channelAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 89400,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80',
    duration: '12:14',
    views: 125400,
    likes: 8930,
    likedByUser: true,
    createdAt: '2026-02-28T18:00:00Z',
    comments: [
      {
        id: 'c3',
        videoId: 'vid_2',
        userId: 'user_alex',
        userName: 'Alex Rivers',
        userAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
        text: 'The lighting in the robot scene is pure art. Inspiring stuff!',
        likes: 14,
        createdAt: '2026-03-01T11:22:00Z',
      },
    ],
  },
  {
    id: 'vid_3',
    title: 'The Future of AI GPUs: Next-Generation Compute Architecture',
    description: 'A deep look into tensor processing units, high-bandwidth memory (HBM3e), optical interconnects, and how data centers are transforming for massive neural networks.',
    category: 'Tech',
    userId: 'user_marcus',
    channelName: 'Marcus Tech & AI',
    channelAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 310000,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
    duration: '07:32',
    views: 290140,
    likes: 16500,
    likedByUser: false,
    createdAt: '2026-03-15T09:00:00Z',
    comments: [],
  },
  {
    id: 'vid_4',
    title: 'Elephant’s Dream: Cinematic 3D Open Film Remastered',
    description: 'The iconic open-source animated film rendered with modern physically based ray tracing and spatial audio.',
    category: 'Design',
    userId: 'user_sarah',
    channelName: 'Sarah Chen',
    channelAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 89400,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
    duration: '10:53',
    views: 94200,
    likes: 6720,
    likedByUser: false,
    createdAt: '2026-03-05T15:30:00Z',
    comments: [],
  },
  {
    id: 'vid_5',
    title: 'Full-Stack TypeScript in 2026: Monorepos, Turborepo & Vitest',
    description: 'How to structure enterprise-grade TypeScript monorepos with code sharing between Express, React, and background workers without dependency hell.',
    category: 'Coding',
    userId: 'user_alex',
    channelName: 'Alex Rivers',
    channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 142000,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80',
    duration: '14:22',
    views: 82100,
    likes: 5400,
    likedByUser: false,
    createdAt: '2026-03-18T11:15:00Z',
    comments: [],
  },
  {
    id: 'vid_6',
    title: 'Sintel: Fantasy Storytelling & High Fantasy Cinematography',
    description: 'A breathtaking adventure of a young warrior searching for her dragon companion through frozen mountains and ancient ruins.',
    category: 'Animation',
    userId: 'user_sarah',
    channelName: 'Sarah Chen',
    channelAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    subscriberCount: 89400,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=80',
    duration: '15:02',
    views: 450100,
    likes: 31200,
    likedByUser: false,
    createdAt: '2026-01-20T10:00:00Z',
    comments: [],
  },
];


function initStorage() {
  if (typeof window === 'undefined') return;
  const isInit = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
  if (!isInit) {
    localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(DEFAULT_VIDEOS));
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
    
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(DEFAULT_USERS[0]));
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(['user_sarah']));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
  }
}


initStorage();

export const localDB = {
  
  getVideos(category?: string): LocalVideo[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.VIDEOS);
      const videos: LocalVideo[] = data ? JSON.parse(data) : DEFAULT_VIDEOS;
      if (!category || category === 'All') return videos;
      return videos.filter((v) => v.category.toLowerCase() === category.toLowerCase());
    } catch {
      return DEFAULT_VIDEOS;
    }
  },

  
  getVideoById(id: string): LocalVideo | null {
    const videos = this.getVideos();
    return videos.find((v) => v.id === id) || null;
  },

  
  incrementViews(id: string): void {
    const videos = this.getVideos();
    const video = videos.find((v) => v.id === id);
    if (video) {
      video.views += 1;
      localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(videos));
    }
  },

  
  toggleLike(id: string): { likes: number; likedByUser: boolean } {
    const videos = this.getVideos();
    const video = videos.find((v) => v.id === id);
    if (!video) return { likes: 0, likedByUser: false };

    video.likedByUser = !video.likedByUser;
    video.likes += video.likedByUser ? 1 : -1;
    localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(videos));
    return { likes: video.likes, likedByUser: video.likedByUser };
  },

  
  addComment(videoId: string, text: string): LocalComment | null {
    if (!text.trim()) return null;
    const user = this.getCurrentUser() || DEFAULT_USERS[0];
    const newComment: LocalComment = {
      id: 'comm_' + Date.now(),
      videoId,
      userId: user.id,
      userName: user.displayName || user.username,
      userAvatar: user.avatarUrl,
      text: text.trim(),
      likes: 0,
      createdAt: new Date().toISOString(),
    };

    const videos = this.getVideos();
    const video = videos.find((v) => v.id === videoId);
    if (video) {
      if (!video.comments) video.comments = [];
      video.comments.unshift(newComment);
      localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(videos));
    }
    return newComment;
  },

  
  addVideo(payload: {
    title: string;
    description: string;
    category: string;
    videoUrl: string;
    thumbnailUrl: string;
    duration?: string;
  }): LocalVideo {
    const user = this.getCurrentUser() || DEFAULT_USERS[0];
    const newVideo: LocalVideo = {
      id: 'vid_' + Date.now(),
      title: payload.title,
      description: payload.description,
      category: payload.category || 'General',
      userId: user.id,
      channelName: user.displayName || user.username,
      channelAvatar: user.avatarUrl,
      subscriberCount: user.subscriberCount || 1,
      videoUrl: payload.videoUrl,
      thumbnailUrl: payload.thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
      duration: payload.duration || '04:30',
      views: 1,
      likes: 1,
      likedByUser: true,
      createdAt: new Date().toISOString(),
      comments: [],
    };

    const videos = this.getVideos();
    videos.unshift(newVideo);
    localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(videos));
    return newVideo;
  },

  
  searchVideos(query: string): LocalVideo[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.getVideos();
    const videos = this.getVideos();
    return videos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.channelName.toLowerCase().includes(q)
    );
  },

  
  getChannelVideos(channelName: string): LocalVideo[] {
    const videos = this.getVideos();
    return videos.filter(
      (v) => v.channelName.toLowerCase() === channelName.toLowerCase()
    );
  },

  
  getCurrentUser(): LocalUser | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  
  login(identifier: string, password?: string): { success: boolean; user?: LocalUser; error?: string } {
    const users = this.getAllUsers();
    const found = users.find(
      (u) =>
        u.email.toLowerCase() === identifier.toLowerCase() ||
        u.username.toLowerCase() === identifier.toLowerCase()
    );

    if (!found) {
      
      const newUser: LocalUser = {
        id: 'user_' + Date.now(),
        username: identifier.split('@')[0],
        displayName: identifier.split('@')[0],
        email: identifier.includes('@') ? identifier : `${identifier}@example.com`,
        avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${identifier}`,
        subscriberCount: 0,
        channelDescription: 'Creator channel on StreamFlow',
        createdAt: new Date().toISOString(),
      };
      this.saveUser(newUser);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(newUser));
      return { success: true, user: newUser };
    }

    if (found.password && password && found.password !== password) {
      return { success: false, error: 'Incorrect password' };
    }

    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(found));
    return { success: true, user: found };
  },

  
  register(data: {
    username: string;
    displayName: string;
    email: string;
    password?: string;
  }): { success: boolean; user?: LocalUser; error?: string } {
    const users = this.getAllUsers();
    if (users.some((u) => u.email.toLowerCase() === data.email.toLowerCase())) {
      return { success: false, error: 'Email already registered' };
    }
    if (users.some((u) => u.username.toLowerCase() === data.username.toLowerCase())) {
      return { success: false, error: 'Username already taken' };
    }

    const newUser: LocalUser = {
      id: 'user_' + Date.now(),
      username: data.username,
      displayName: data.displayName || data.username,
      email: data.email,
      password: data.password || 'password123',
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${data.username}`,
      subscriberCount: 0,
      channelDescription: 'New creator on StreamFlow',
      createdAt: new Date().toISOString(),
    };

    this.saveUser(newUser);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(newUser));
    return { success: true, user: newUser };
  },

  
  logout(): void {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  },

  
  getSubscriptions(): string[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  isSubscribed(channelIdOrName: string): boolean {
    const subs = this.getSubscriptions();
    return subs.includes(channelIdOrName);
  },

  toggleSubscribe(channelIdOrName: string): boolean {
    const subs = this.getSubscriptions();
    const index = subs.indexOf(channelIdOrName);
    let subscribed = false;
    if (index > -1) {
      subs.splice(index, 1);
      subscribed = false;
    } else {
      subs.push(channelIdOrName);
      subscribed = true;
    }
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(subs));
    return subscribed;
  },

  
  resetDefaults(): void {
    localStorage.removeItem(STORAGE_KEYS.INITIALIZED);
    localStorage.removeItem(STORAGE_KEYS.VIDEOS);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    localStorage.removeItem(STORAGE_KEYS.SUBSCRIPTIONS);
    initStorage();
  },

  
  getAllUsers(): LocalUser[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USERS);
      return data ? JSON.parse(data) : DEFAULT_USERS;
    } catch {
      return DEFAULT_USERS;
    }
  },

  saveUser(user: LocalUser): void {
    const users = this.getAllUsers();
    users.push(user);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },
};
