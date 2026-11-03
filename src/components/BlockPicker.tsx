// ============================================
// BlockMaster - BlockPicker (Drag Source)
// ============================================

import { useGame } from '../store/GameContext';
import './BlockPicker.css';

interface BlockPickerProps {
  onDragStart: (blockIndex: number, x: number, y: number) => void;
  isDragging: boolean;
  dragBlockIndex: number;
}

export default function BlockPicker({ onDragStart, isDragging }: BlockPickerProps) {
  const { state } = useGame();
  const { blocks } = state;

  const handleTouchStart = (index: number, e: React.TouchEvent) => {
    if (blocks[index].used) return;
    e.preventDefault();
    e.stopPropagation();
    const touch = e.touches[0];
    onDragStart(index, touch.clientX, touch.clientY);
  };

  const allUsed = blocks.every(b => b.used);

  return (
    <div>
      <div className="block-picker">
        {blocks.map((block, index) => {
          const rows = block.shape.length;
          const cols = block.shape[0]?.length ?? 0;

          return (
            <div
              key={block.id}
              className={`block-item ${block.used ? 'used' : ''}`}
              onTouchStart={(e) => handleTouchStart(index, e)}
            >
              <div
                className="block-shape"
                style={{
                  gridTemplateColumns: `repeat(${cols}, 14px)`,
                  gridTemplateRows: `repeat(${rows}, 14px)`,
                }}
              >
                {block.shape.flatMap((row, r) =>
                  row.map((filled, c) => (
                    <div
                      key={`${r}-${c}`}
                      className={`block-shape-cell ${filled ? 'filled' : 'empty'}`}
                      style={filled ? { background: block.color } : undefined}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="block-picker-hint" style={{ visibility: (!allUsed && !isDragging) ? 'visible' : 'hidden' }}>
        Bloğu sürükleyerek yerleştir
      </div>
    </div>
  );
}
