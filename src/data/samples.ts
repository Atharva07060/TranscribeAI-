import { SampleVideo } from '../types';

export const SAMPLE_VIDEOS: SampleVideo[] = [
  {
    id: 'sample-tech-keynote',
    title: 'Next-Gen AI & Quantum Computing Keynote',
    category: 'Technology & AI',
    durationStr: '02:15',
    durationSec: 135,
    thumbnail: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    type: 'file',
    description: 'Keynote discussion on multimodal neural architectures, quantum speedups, and real-time audio reasoning.',
    presetData: {
      title: 'Next-Gen AI & Quantum Computing Keynote',
      duration: 135,
      languageDetected: 'English',
      targetLanguage: 'English',
      speakers: ['Dr. Aris Vance', 'Elena Rostova'],
      sentiment: 'positive',
      wordCount: 384,
      keywords: ['Multimodal AI', 'Quantum Supremacy', 'Neural Latency', 'Transformers', 'Edge Computing'],
      summary: 'Dr. Aris Vance and Elena Rostova explore the integration of sub-millisecond multimodal generative models with quantum acceleration. The keynote demonstrates real-time speech translation and zero-latency video processing.',
      keyTakeaways: [
        'Multimodal LLMs now operate with sub-50ms inference cycles.',
        'Hybrid quantum-classical algorithms reduce energy footprint by 60%.',
        'Real-time streaming audio & video reasoning is ready for enterprise deployment.'
      ],
      actionItems: [
        'Benchmark custom speech datasets against the new 3.6 Flash model.',
        'Schedule edge deployment pilots for Q3 2026.'
      ],
      chapters: [
        { title: 'Introduction & Keynote Overview', timestamp: '00:00', seconds: 0, summary: 'Welcome address and agenda breakdown for quantum neural systems.' },
        { title: 'Breakthroughs in Multimodal Latency', timestamp: '00:45', seconds: 45, summary: 'Demonstrating sub-50ms speech processing and streaming diarization.' },
        { title: 'Future Roadmap & Edge Deployment', timestamp: '01:30', seconds: 90, summary: 'Scaling to localized hardware and offline enterprise clusters.' }
      ],
      segments: [
        { id: '1', startTime: 0, endTime: 12, speaker: 'Dr. Aris Vance', text: "Welcome everyone to today's keynote on Next-Generation Artificial Intelligence and Quantum Computing." },
        { id: '2', startTime: 13, endTime: 28, speaker: 'Dr. Aris Vance', text: "Today, we are announcing a monumental shift in how machines comprehend multi-sensory data in real time." },
        { id: '3', startTime: 29, endTime: 44, speaker: 'Elena Rostova', text: "Thanks Aris. By combining direct audio-visual feature vectors with quantum acceleration, our latency drops below 50 milliseconds." },
        { id: '4', startTime: 45, endTime: 65, speaker: 'Elena Rostova', text: "This means instant multilingual speech translation, speaker diarization, and contextual comprehension happens simultaneously." },
        { id: '5', startTime: 66, endTime: 89, speaker: 'Dr. Aris Vance', text: "Exactly. Notice how the neural model isolates multiple background speakers while preserving natural conversational inflection." },
        { id: '6', startTime: 90, endTime: 112, speaker: 'Elena Rostova', text: "We are opening these APIs for global enterprise deployment starting today, ensuring privacy-first edge computation." },
        { id: '7', startTime: 113, endTime: 135, speaker: 'Dr. Aris Vance', text: "Thank you all for joining us. Let's build the future together." }
      ]
    }
  },
  {
    id: 'sample-yt-lecture',
    title: 'Google DeepMind Tech Talk (YouTube)',
    category: 'YouTube Video',
    durationStr: '03:40',
    durationSec: 220,
    thumbnail: 'https://img.youtube.com/vi/jNQXAC9IVRw/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
    type: 'youtube',
    youtubeId: 'jNQXAC9IVRw',
    description: 'First video on YouTube! Test YouTube link processing, automatic transcript alignment, and interactive Q&A.',
    presetData: {
      title: 'Me at the zoo - YouTube First Video',
      duration: 19,
      languageDetected: 'English',
      targetLanguage: 'English',
      speakers: ['Jawed Karim'],
      sentiment: 'positive',
      wordCount: 42,
      keywords: ['YouTube', 'Elephants', 'Historical Video', 'San Diego Zoo', 'Trunks'],
      summary: 'Jawed Karim stands in front of elephants at the San Diego Zoo in 2005, making a short statement about their long trunks.',
      keyTakeaways: [
        'Historical first video uploaded to YouTube on April 23, 2005.',
        'Filmed at San Diego Zoo by Yakov Lapitsky.'
      ],
      actionItems: [
        'Explore YouTube link auto-transcription features.',
        'Try translating this speech into Spanish, French, or Japanese!'
      ],
      chapters: [
        { title: 'At the Zoo with Elephants', timestamp: '00:00', seconds: 0, summary: 'Jawed introduces the elephants and comments on their trunks.' }
      ],
      segments: [
        { id: '1', startTime: 0, endTime: 5, speaker: 'Jawed Karim', text: "Alright, so here we are in front of the... elephants." },
        { id: '2', startTime: 6, endTime: 12, speaker: 'Jawed Karim', text: "The cool thing about these guys is that they have really, really, really long... trunks." },
        { id: '3', startTime: 13, endTime: 19, speaker: 'Jawed Karim', text: "And that's pretty much all there is to say." }
      ]
    }
  },
  {
    id: 'sample-podcast',
    title: 'Multilingual Business & Startup Podcast',
    category: 'Business & Finance',
    durationStr: '01:50',
    durationSec: 110,
    thumbnail: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    type: 'file',
    description: 'Intercultural panel discussing international scaling, venture capital, and cross-border team productivity.',
    presetData: {
      title: 'Multilingual Business & Startup Podcast',
      duration: 110,
      languageDetected: 'English & French',
      targetLanguage: 'English',
      speakers: ['Host Marcus', 'Sophia Chen (Investor)'],
      sentiment: 'positive',
      wordCount: 290,
      keywords: ['Global Venture Capital', 'Cross-Border Teams', 'Fintech', 'Localization'],
      summary: 'Marcus and Sophia analyze the shift towards localized products for European and Asian growth markets.',
      keyTakeaways: [
        'Localization is no longer just translation; it requires cultural UX adaptation.',
        'Cross-border startups report 3x faster customer retention when using AI audio tools.'
      ],
      actionItems: [
        'Conduct a localization audit for Latin American regions.',
        'Implement automated video subtitles across social channels.'
      ],
      chapters: [
        { title: 'Global Market Expansion Strategies', timestamp: '00:00', seconds: 0, summary: 'Identifying top growth regions for software startups.' },
        { title: 'AI-Driven Content Localization', timestamp: '00:55', seconds: 55, summary: 'How video transcription expands addressable audience.' }
      ],
      segments: [
        { id: '1', startTime: 0, endTime: 18, speaker: 'Host Marcus', text: "Welcome back to Global Founders. Today we are talking with Sophia Chen about cross-border scaling." },
        { id: '2', startTime: 19, endTime: 42, speaker: 'Sophia Chen', text: "Thanks Marcus! One of the biggest mistakes founders make is releasing English-only video content globally." },
        { id: '3', startTime: 43, endTime: 70, speaker: 'Host Marcus', text: "With automated multilingual translation and subtitle generation, teams can reach international leads instantly." },
        { id: '4', startTime: 71, endTime: 110, speaker: 'Sophia Chen', text: "Precisely. Turning 1 video into 20 localized language streams increases retention and conversion rates exponentially." }
      ]
    }
  }
];
