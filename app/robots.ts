import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/config/site';

export default function robots(): MetadataRoute.Robots {
  const aiAgents = [
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-Web',
    'anthropic-ai',
    'PerplexityBot',
    'Perplexity-User',
    'Google-Extended',
    'Applebot-Extended',
    'CCBot',
  ];

  // The public read-only data for agents, inside the otherwise closed /api/.
  const forAgents = ['/api/agent/', '/mcp', '/openapi.json'];

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', ...forAgents],
        disallow: ['/api/', '/admin', '/dashboard', '/search'],
      },
      ...aiAgents.map((userAgent) => ({
        userAgent,
        allow: ['/', '/llms.txt', '/llms-full.txt', ...forAgents],
        disallow: ['/api/', '/admin', '/dashboard', '/search'],
      })),
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
