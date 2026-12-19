/**
 * Student reviews — "Website sections./Seventh section.png" (section 7, id="#reviews").
 *
 * Copy supplied by the client (Boss, Dec 2026): five testimonials, one of them
 * in Bangla. Photos live in `public/images/reviews/`; a review whose photo has
 * not been mapped yet keeps `avatar: null` so the avatar circle shows the
 * generic silhouette — no face is ever guessed.
 */

export type Review = {
  quote: string;
  name: string;
  location: string;
  /** Reviewer photo. `null` = not supplied → the avatar renders a generic placeholder. */
  avatar: string | null;
};

export const reviews: Review[] = [
  {
    quote:
      "I didn't even know that there were specific rules to American English. Now I know them and if I practice regularly, the rules will stay in my mind and I think it will guide me in my future and really help me on this journey.\n\nYou (the teacher) are super helpful and consistent. That motivates us. Students who want to level up their confidence in speaking English will get proper guidance from a teacher who knows how to teach students ‘how to learn English’, especially American English.",
    name: "Nur Alam Rabbi",
    location: "Narsingdi",
    avatar: null,
  },
  {
    quote:
      "I never truly realized the importance of English—not even during my university years—as much as I do now. After thinking about it for a long time and searching for the right opportunity, I finally decided to join this course, although I was quite nervous and full of doubts at the beginning. To be honest, I never imagined that I would finish the course with such a high level of satisfaction.",
    name: "Lima Rahman",
    location: "Rajbari",
    avatar: "/images/reviews/lima-vabi.jpg",
  },
  {
    quote:
      "Before joining this course, my English was quite broken. I wasn't confident enough to express my thoughts. I tried several other English courses, but I couldn't find what I was really looking for. Then I joined this course, and I found something really different.\n\nOur teacher, I think, he's the best teacher. He doesn't follow the same fixed syllabus for everyone. He tries to understand each student's problem and teaches according to their needs.",
    name: "Jayed Ahmad Sifat",
    location: "Jamalpur",
    avatar: "/images/reviews/jayed-sifat.jpg",
  },
  {
    quote:
      "২০২০ সাল থেকে ইংরেজি শেখার চেষ্টা করছি। অনেক শিক্ষকের কাছে পড়েছি। সবার প্রতি যথাযথ সম্মান রেখেই বলছি, আমার দেখা সবচেয়ে দক্ষ ও স্কিলফুল ইংরেজি শিক্ষকদের মধ্যে অন্যতম হলেন The School of Mastery-এর পরিচালক মোহাম্মদ আলী ছিদ্দিকী স্যার।\n\nবিশেষ করে তাঁর Pronunciation শুনলে যে কেউ অবাক হতে বাধ্য। প্রথমবার যখন তাঁর ইংরেজি বলার ধরন শুনেছিলাম, সত্যিই মুগ্ধ হয়েছিলাম। এতটা স্বতঃস্ফূর্ত, নিখুঁত এবং সাবলীল উচ্চারণ—অনেকটা Native American English speakers-দের মতো!\n\nঅবাক লাগে, বাংলাদেশে এত অসাধারণ দক্ষতাসম্পন্ন একজন শিক্ষক রয়েছেন, অথচ অনেকেই তাঁকে এখনো সেভাবে চেনেন না। বিষয়টি সত্যিই দুঃখজনক।\n\nআমি বিশ্বাস করি, যথাযথ পরিচিতি ও মূল্যায়ন পেলে একদিন মোহাম্মদ আলী ছিদ্দিকী স্যার বাংলাদেশের শীর্ষস্থানীয় ইংরেজি শিক্ষকদের একজন হিসেবে প্রতিষ্ঠিত হবেন।\n\nস্যারের জন্য আন্তরিক শ্রদ্ধা ও শুভকামনা।",
    name: "Abdur Rahman",
    location: "Mymensingh",
    avatar: null,
  },
  {
    quote:
      "This is undoubtedly one of the best English courses I have ever taken. What makes this course special is its strong focus on pronunciation, particularly the American accent. The teacher's teaching methods are excellent, effective, and easy to follow. After completing this course, I noticed a remarkable improvement in my pronunciation and speaking skills. My English now sounds much more natural, rather than being influenced by typical Bengali pronunciation. I also know several people who took other English courses before joining this one and found this course even more beneficial. I would highly recommend it to anyone who wants to speak English confidently with clear, natural, and authentic pronunciation.",
    name: "Asif Mahadi",
    location: "",
    avatar: "/images/reviews/asif-mahadi.jpg",
  },
];
