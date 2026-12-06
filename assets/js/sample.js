// Sample letter. Every name, company and detail here is invented.
import { settingsWithDefaults } from './doc-engine.js';
import { today } from './letter-model.js';
export function sampleLetter(settings) {
  return {
    v: 1,
    contact: { name: 'Avery Example', headline: 'Operations Analyst', email: 'avery@example.com', phone: '(555) 010-0142', location: 'Springfield, USA', website: '', linkedin: 'linkedin.com/in/avery-example' },
    to: { company: 'Example Robotics', role: 'Operations Manager', recipient: 'Jamie Placeholder', recipientTitle: 'Director of Operations', address: '', date: today() },
    body: {
      hook: 'I was excited to see the Operations Manager opening at Example Robotics. I turn messy processes into simple systems that save real money, and I would love to do that for your growing team.',
      whyMe: 'At Example Freight Co., I built a route-cost dashboard that 40 dispatchers use every day, cutting fuel spend 12% in its first year. I also led a five-person project that replaced paper delivery logs with a mobile form, giving the team back 9 hours a week, and I reduced late shipments from 8% to 3% by redesigning our daily scheduling with the warehouse.',
      whyThem: 'Example Robotics is scaling fast, and your recent move into same-day service is exactly the kind of challenge I enjoy: lots of moving parts, tight timelines and a real customer at the end of every order. I would bring a calm, data-first approach and a habit of building tools people actually use.',
      closing: 'Thank you for your time and consideration. I would welcome the chance to talk about how I can help Example Robotics keep growing without the growing pains.',
    },
    greeting: '', signoff: '', tone: 'warm',
    settings: settings || settingsWithDefaults({ template: 'modern', size: 11 }),
  };
}
