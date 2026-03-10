import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';

export default function ModuleActivityChart({ modules = [] }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const resizeObserver = new ResizeObserver(entries => {
      if (!entries || !entries.length) return;
      setWindowSize({ width: entries[0].contentRect.width, height: entries[0].contentRect.height || 450 });
    });
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!modules || !modules.length || !windowSize.width) return;

    const width = windowSize.width;
    const height = Math.max(windowSize.height, 400);

    d3.select(svgRef.current).selectAll("*").remove();

    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height);

    // Filter out invalid modules and nest directly under a dummy root for pack layout
    const validModules = modules.filter(m => m.name && (m.file_count || 0) > 0);
    if (validModules.length === 0) return;

    const pack = d3.pack()
      .size([width - 10, height - 10])
      .padding(8);

    const root = d3.hierarchy({ children: validModules })
      .sum(d => d.file_count || 1)
      .sort((a, b) => b.value - a.value);

    const nodes = pack(root).leaves();

    const maxComplexity = d3.max(validModules, d => d.total_complexity) || 100;
    
    // Scale for opacity/color based on total_complexity. Cyan is cool, Green/Red is hot.
    const colorScale = d3.scaleSequential()
      .domain([0, maxComplexity])
      .interpolator(d3.interpolateHslLong("#005f73", "#39ff14"));

    const tooltip = d3.select("body")
      .append("div")
      .style("opacity", 0)
      .style("position", "absolute")
      .attr("class", "bg-[#0a0e1a] border border-[#39ff14] text-white p-3 rounded shadow-[0_0_15px_rgba(57,255,20,0.3)] font-mono text-xs z-50 pointer-events-none transition-opacity");

    const leaf = svg.selectAll("g")
      .data(nodes)
      .join("g")
      .attr("transform", d => `translate(${d.x},${d.y})`);

    // Glow filter for bubbles
    const defs = svg.append("defs");
    const filter = defs.append("filter").attr("id", "bubble-glow");
    filter.append("feGaussianBlur").attr("stdDeviation", "2").attr("result", "coloredBlur");
    const feMerge = filter.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "coloredBlur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    leaf.append("circle")
      .attr("r", 0) // start radius 0 for animation
      .attr("fill", d => colorScale(d.data.total_complexity || 0))
      .attr("fill-opacity", 0.8)
      .attr("stroke", d => d.data.total_complexity > maxComplexity * 0.7 ? "#ff1439" : "#ffffff")
      .attr("stroke-width", d => d.data.total_complexity > maxComplexity * 0.7 ? 2 : 1)
      .style("cursor", "crosshair")
      .on("mouseover", (event, d) => {
        d3.select(event.currentTarget).attr("stroke", "#00d9ff").attr("stroke-width", 3);
        tooltip.transition().duration(200).style("opacity", 1);
        tooltip.html(`
          <div class="font-bold text-green-accent mb-2 border-b border-gray-700 pb-2">${d.data.name}</div>
          <div class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <span class="text-gray-400">Files:</span> <span class="text-white font-bold text-right">${d.data.file_count}</span>
            <span class="text-gray-400">Complexity:</span> <span class="text-white text-right font-bold">${d.data.total_complexity}</span>
            <span class="text-gray-400">Dependency Weight:</span> <span class="text-cyan-accent text-right font-bold">${d.data.dependency_weight || 0}</span>
          </div>
        `)
          .style("left", (event.pageX + 20) + "px")
          .style("top", (event.pageY - 20) + "px");
      })
      .on("mousemove", (event) => {
        tooltip.style("left", (event.pageX + 20) + "px")
               .style("top", (event.pageY - 20) + "px");
      })
      .on("mouseout", (event, d) => {
        d3.select(event.currentTarget).attr("stroke", d.data.total_complexity > maxComplexity * 0.7 ? "#ff1439" : "#ffffff").attr("stroke-width", d.data.total_complexity > maxComplexity * 0.7 ? 2 : 1);
        tooltip.transition().duration(500).style("opacity", 0);
      })
      .transition()
      .duration(1000)
      .delay((d, i) => i * 30 + (d.data.file_count * 2)) // Stagger randomly/sized
      .ease(d3.easeElasticOut)
      .attr("r", d => Math.max(0, d.r - 2));

    leaf.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", ".3em")
      .attr("class", "font-mono font-bold pointer-events-none fill-white drop-shadow-md")
      // Only show text if bubble is large enough (e.g. radius > 25)
      .text(d => d.r > 25 ? (d.data.name.split('/').pop() || d.data.name) : "")
      .style("font-size", d => Math.min(12, d.r / 3) + "px") // scale text a bit
      .style("opacity", 0)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 30 + 500)
      .style("opacity", 1);

    return () => tooltip.remove();

  }, [modules, windowSize]);

  return (
    <div className="w-full h-full min-h-[450px] relative border border-gray-800 rounded-lg bg-navy-bg shadow-[inset_0_0_20px_rgba(30,58,138,0.3)] flex flex-col pt-2 overflow-hidden" ref={containerRef}>
      <div className="px-5 pt-3 pb-2 flex justify-between items-center bg-transparent z-10 w-full backdrop-blur-sm">
        <h3 className="text-white font-syne text-xl">Module Density</h3>
        <div className="flex items-center gap-3">
          <div className="text-[10px] font-mono text-gray-400">Bubble Size = File Count</div>
          <div className="w-px h-3 bg-gray-700"></div>
          <div className="text-[10px] font-mono text-gray-400">Color = Complexity</div>
        </div>
      </div>
      <div className="flex-1 relative w-full h-full min-h-[400px]">
        {(!modules || modules.length === 0) ? (
          <div className="absolute inset-0 flex items-center justify-center text-gray-500 font-mono text-sm">No module metrics available</div>
        ) : (
          <svg ref={svgRef} className="absolute inset-0 w-full h-full"></svg>
        )}
      </div>
    </div>
  );
}
