(function(Scratch) {
  'use strict';

  const activeSleeps = new Map();

  if (Scratch.vm && Scratch.vm.runtime) {
    Scratch.vm.runtime.on('PROJECT_STOP_ALL', () => {
      for (const targets of activeSleeps.values()) {
        for (const cancel of targets) cancel();
      }
      activeSleeps.clear();
    });
  }

  class InterruptibleUtils {
    getInfo() {
      return {
        id: 'interruptutils',
        name: 'Interrupt Utilities',
        color1: '#4a4a4a',
        blocks: [
          {
            opcode: 'waitWithInterrupt',
            blockType: Scratch.BlockType.COMMAND,
            text: 'wait [SECS] seconds or until interrupted by [LABEL]',
            arguments: {
              SECS: { type: Scratch.ArgumentType.NUMBER, defaultValue: 5 },
              LABEL: { type: Scratch.ArgumentType.STRING, defaultValue: 'cancel' }
            }
          },
          {
            opcode: 'triggerInterrupt',
            blockType: Scratch.BlockType.COMMAND,
            text: 'trigger interrupt [LABEL]',
            arguments: {
              LABEL: { type: Scratch.ArgumentType.STRING, defaultValue: 'cancel' }
            }
          }
        ]
      };
    }

    waitWithInterrupt(args) {
      const seconds = Scratch.Cast.toNumber(args.SECS);
      if (seconds <= 0) return;

      const label = Scratch.Cast.toString(args.LABEL);

      return new Promise((resolve) => {
        const cleanUp = () => {
          const set = activeSleeps.get(label);
          if (set) {
            set.delete(cancel);
            if (set.size === 0) activeSleeps.delete(label);
          }
        };

        const cancel = () => {
          clearTimeout(timeoutId);
          cleanUp();
          resolve();
        };

        const timeoutId = setTimeout(() => {
          cleanUp();
          resolve();
        }, seconds * 1000);

        if (!activeSleeps.has(label)) {
          activeSleeps.set(label, new Set());
        }
        activeSleeps.get(label).add(cancel);
      });
    }

    triggerInterrupt(args) {
      const label = Scratch.Cast.toString(args.LABEL);
      const targets = activeSleeps.get(label);

      if (targets) {
        activeSleeps.delete(label);
        for (const cancel of targets) {
          cancel();
        }
      }
    }
  }

  Scratch.extensions.register(new InterruptibleUtils());
})(Scratch);