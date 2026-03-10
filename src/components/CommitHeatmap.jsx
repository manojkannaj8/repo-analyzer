import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';

export default function CommitHeatmap({ commits = [] }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const resizeObserver = new ResizeObserver(entries => {
      if (!entries || !entries.length) return;
      setWindowSize({ width: entries[0].contentRect.width, height: entries[0].contentRect.height || 300 });
    });
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!windowSize.width || !containerRef.current || !commits) return;

    // Heatmap config
    const width = windowSize.width;
    const padding = 2;
    // Calculate cell size based on width and 52 weeks (plus margins for labels)
    const cellSize = Math.min((width - 60) / 53, 16);
    const height = cellSize * 7 + 40; 
    
    d3.select(svgRef.current).selectAll("*").remove();

    if (commits.length === 0) return;
    
    // Group commits by date (YYYY-MM-DD)
    const commitsByDate = new Map();
    let minDateStr = null;
    let maxDateStr = null;

    commits.forEach(c => {
      if (!c.date) return;
      const d = new Date(c.date);
      if (isNaN(d.getTime())) return;
      
      const key = d.toISOString().split('T')[0];
      if (!commitsByDate.has(key)) {
        commitsByDate.set(key, { count: 1, author: c.author });
      } else {
        const entry = commitsByDate.get(key);
        entry.count++;
      }

      if (!minDateStr || key < minDateStr) minDateStr = key;
      if (!maxDateStr || key > maxDateStr) maxDateStr = key;
    });

    if (commitsByDate.size === 0) return;

    // Use current date as end date, minus 52 weeks as start date
    // Or base it purely on maxDate if it's an old repo
    const end = new Date(maxDateStr || new Date());
    // Move to end of that week (Saturday)
    end.setDate(end.getDate() + (6 - end.getDay()));
    
    const start = new Date(end);
    start.setDate(start.getDate() - (52 * 7) + 1);

    const timeDays = d3.timeDays(start, d3.timeDay.offset(end, 1));

    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .append("g")
      .attr("transform", `translate(45, 25)`);

    const colorScale = d3.scaleThreshold()
      .domain([1, 3, 6, 10])
      .range(["#1e293b", "#005f73", "#00d9ff", "#0aa688", "#39ff14"]); 
      // 0 = 1e293b by default manually inside the fill attr

    // Generate axis labels
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    svg.selectAll(".dayLabel")
      .data(days)
      .join("text")
      .text(d => d)
      .attr("x", -10)
      .attr("y", (d, i) => i * cellSize + cellSize / 2)
      .attr("text-anchor", "end")
      .attr("alignment-baseline", "middle")
      .attr("class", "font-mono text-[10px] fill-gray-500");

    const timeMonths = d3.timeMonths(start, end);
    svg.selectAll(".monthLabel")
      .data(timeMonths)
      .join("text")
      .text(d => d3.timeFormat("%b")(d))
      .attr("x", d => d3.timeWeek.count(start, d) * cellSize)
      .attr("y", -8)
      .attr("class", "font-mono text-[10px] fill-gray-400 font-bold");

    const tooltip = d3.select("body")
      .append("div")
      .style("opacity", 0)
      .style("position", "absolute")
      .attr("class", "bg-[#0a0e1a] border border-[#00d9ff] text-white p-3 rounded shadow-[0_0_15px_rgba(0,217,255,0.3)] font-mono text-xs z-50 pointer-events-none transition-opacity");

    // Heatmap cells
    svg.selectAll(".day-cell")
      .data(timeDays)
      .join("rect")
      .attr("class", "day-cell cursor-none")
      .attr("width", cellSize - padding)
      .attr("height", cellSize - padding)
      .attr("x", d => d3.timeWeek.count(start, d) * cellSize)
      .attr("y", d => d.getDay() * cellSize)
      .attr("rx", 2)
      .attr("fill", d => {
        const key = d.toISOString().split('T')[0];
        const record = commitsByDate.get(key);
        return record ? colorScale(record.count) : "#111827"; // Dark gray for empty
      })
      .attr("stroke", "transparent")
      .attr("stroke-width", 1)
      .style("opacity", 0)
      .on("mouseover", (event, d) => {
        const key = d.toISOString().split('T')[0];
        const record = commitsByDate.get(key);
        
        d3.select(event.currentTarget)
          .attr("stroke", "#ffffff")
          .attr("stroke-width", 2);
        
        tooltip.transition().duration(200).style("opacity", 1);
        tooltip.html(`
          <div class="font-bold text-cyan-accent mb-1">${d3.timeFormat("%b %d, %Y")(d)}</div>
          <div class="text-gray-300 grid grid-cols-2 gap-x-4">
            <span>Commits:</span> <span class="text-white font-bold text-right">${record ? record.count : 0}</span>
          </div>
          ${record && record.author ? `<div class="text-gray-400 mt-2 pt-2 border-t border-gray-800 wrap-break-word max-w-[200px]">Top Author: <span class="text-green-accent">${record.author}</span></div>` : ''}
        `)
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY + 10) + "px");
      })
      .on("mousemove", (event) => {
        tooltip.style("left", (event.pageX + 10) + "px")
               .style("top", (event.pageY + 10) + "px");
      })
      .on("mouseout", (event) => {
        d3.select(event.currentTarget)
          .attr("stroke", "transparent")
          .attr("stroke-width", 1);
        tooltip.transition().duration(500).style("opacity", 0);
      })
      .transition()
      .duration(600)
      .delay(d => {
        const week = d3.timeWeek.count(start, d);
        const day = d.getDay();
        return (week * 20) + (day * 30); // Reveal left to right, top to bottom
      })
      .style("opacity", 1);

    return () => tooltip.remove();

  }, [commits, windowSize]);

  return (
    <div className="w-full flex flex-col border border-gray-800 rounded-lg bg-navy-bg p-5 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)] overflow-x-auto overflow-y-hidden" ref={containerRef}>
      <h3 className="text-white font-syne text-xl mb-4 font-bold flex items-center justify-between">
        Activity Grid
        <span className="text-cyan-accent font-mono text-xs font-normal">Last 52 weeks</span>
      </h3>
      {(!commits || commits.length === 0) ? (
        <div className="flex items-center justify-center p-10 text-gray-500 font-mono text-sm">No commit history available</div>
      ) : (
        <>
          <svg ref={svgRef}></svg>
          <div className="flex items-center justify-end mt-4 text-xs font-mono text-gray-500 gap-1.5 self-end mr-4">
            <span>Less</span>
            <div className="w-3 h-3 rounded bg-[#111827]"></div>
            <div className="w-3 h-3 rounded bg-[#005f73]"></div>
            <div className="w-3 h-3 rounded bg-cyan-accent"></div>
            <div className="w-3 h-3 rounded bg-[#0aa688]"></div>
            <div className="w-3 h-3 rounded bg-green-accent"></div>
            <span>More</span>
          </div>
        </>
      )}
    </div>
  );
}
