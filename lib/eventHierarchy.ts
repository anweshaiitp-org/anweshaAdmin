import type { Event } from '@/types/events';

export interface EventHierarchyInfo {
  depth: 0 | 1;
  parentName?: string;
  childCount: number;
}

export const groupEventsByParent = (events: Event[], allEvents: Event[] = events) => {
  const names = new Map(allEvents.map((event) => [event.id, event.name]));
  const present = new Set(events.map((event) => event.id));
  const children = new Map<string, Event[]>();
  for (const event of events) {
    if (event.parent_event_id && present.has(event.parent_event_id)) {
      children.set(event.parent_event_id, [...(children.get(event.parent_event_id) || []), event]);
    }
  }
  const childCounts = new Map<string, number>();
  for (const event of allEvents) {
    if (event.parent_event_id) childCounts.set(event.parent_event_id, (childCounts.get(event.parent_event_id) || 0) + 1);
  }

  const ordered: Event[] = [];
  const info: Record<string, EventHierarchyInfo> = {};
  for (const event of events) {
    if (event.parent_event_id && present.has(event.parent_event_id)) continue;
    ordered.push(event);
    info[event.id] = {
      depth: 0,
      parentName: event.parent_event_id ? names.get(event.parent_event_id) || event.parent_event_id : undefined,
      childCount: childCounts.get(event.id) || 0
    };
    for (const child of children.get(event.id) || []) {
      ordered.push(child);
      info[child.id] = { depth: 1, parentName: event.name, childCount: 0 };
    }
  }
  return { ordered, info };
};
