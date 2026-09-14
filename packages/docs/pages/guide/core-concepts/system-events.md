# System Events

Systems are isolated from one another and do not communicate through direct references. Instead,
GameKit uses **events** to pass transient information between systems.

A system can emit an event, and other systems can process them.

## Emitting Events

Events represent facts that occurred during gameplay, such as damage being dealt, an entity being
destroyed or an item being collected.

A system event in GameKit has the following structure:

```typescript
type Event = { type: string, data: any }
```

To emit an event, use the context object passed to either the `start` or `update` lifecycle
functions.

```typescript
export const damageSystem = createSystem({
  id: "damage",
  componentFactories: [health],
  update(state, entities, ctx) {
    for (const entity of entities) {
      if (/* damage logic is true */) {
        ctx.emit({
          type: "damage",
          data: {
            amount: 10,
            entity: entity.id,
          },
        });
      }
    }
  },
});
```

The great part is, the emitting system doesn't need to know which systems will process the event or
if the event is even processed at all.

## Processing Events

Systems can declare the `react` lifecycle function to receive events generated during the update
phase of the frame.

By processing events at a defined lifecycle boundary `react()` rather than triggering other systems
immediately, GameKit keeps its execution predictable and prevents hidden chains of callbacks.

```ts
const gameManagerSystem = defineSystem({
  id: "health",
  react(state, events) {
    // Events is a map of event types to event arrays
    /* 
    {
     "damage": [
       { amount: 10, entity: 1 },
       { amount: 5, entity: 13 },
     ],
     "another-event": []
    } 
    */

    for (const event of events["damage"]) {
      // Process damage events
    }
  },
});
```

## Events vs Components

While events, just like components, represent data, components represent persistent entity state
while events represent transient occurrences.

Another way to look at it is: **component data represent what an entity is**, while **event data
represent something that happened**.
