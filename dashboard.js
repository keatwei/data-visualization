/**
 * Medical Analytics Dashboard - Core Logic (Debug Version)
 */

console.log('Main.js loaded');

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOMContentLoaded triggered');
    // Inject tooltip element
    const tooltip = d3.select('body')
        .append('div')
        .attr('id', 'tooltip')
        .style('display', 'none');

    loadData();
});

const colors = {
    smoker: '#f0883e',    // Orange
    nonSmoker: '#58a6ff', // Blue
    grid: 'rgba(240, 246, 252, 0.1)'
};

async function loadData() {
    console.log('loadData started');
    try {
        const data = await d3.csv('medical-charges.csv', d => ({
            age: +d.age,
            sex: d.sex,
            bmi: +d.bmi,
            children: +d.children,
            smoker: d.smoker,
            region: d.region,
            charges: +d.charges
        }));

        console.log('Data loaded:', data.length, 'records');
        initDashboard(data);

        // Handle resize
        window.addEventListener('resize', () => {
            console.log('Window resized');
            d3.selectAll('svg').remove();
            renderAllCharts(data);
        });

    } catch (error) {
        console.error('Error loading data:', error);
    }
}

function initDashboard(data) {
    console.log('initDashboard called');
    calculateAndAnimateKPIs(data);
    renderAllCharts(data);
    animateEntrance();
}

function renderAllCharts(data) {
    console.log('renderAllCharts called');
    try {
        renderScatterPlot(data);
        console.log('Scatter plot rendered');
        renderRegionalBarChart(data);
        console.log('Regional chart rendered');
        renderBMIDistribution(data);
        console.log('BMI distribution rendered');
    } catch (e) {
        console.error('Error in renderAllCharts:', e);
    }
}

/* KPI LOGIC */
function calculateAndAnimateKPIs(data) {
    const avgCharge = d3.mean(data, d => d.charges);
    const avgBMI = d3.mean(data, d => d.bmi);
    const smokerRatio = (data.filter(d => d.smoker === 'yes').length / data.length) * 100;

    animateValue('val-avg-charge', 0, avgCharge, v => `$${Math.round(v).toLocaleString()}`);
    animateValue('val-avg-bmi', 0, avgBMI, v => v.toFixed(1));
    animateValue('val-smoker-ratio', 0, smokerRatio, v => `${v.toFixed(1)}%`);
    animateValue('val-sample-size', 0, data.length, v => Math.round(v).toLocaleString());
}

function animateValue(id, start, end, formatFn) {
    const obj = { value: start };
    const el = document.getElementById(id);
    if (!el) {
        console.error('KPI element not found:', id);
        return;
    }
    anime({
        targets: obj,
        value: end,
        duration: 2000,
        easing: 'easeOutExpo',
        update: () => { el.innerText = formatFn(obj.value); }
    });
}

/* SCATTER PLOT */
function renderScatterPlot(data) {
    console.log('renderScatterPlot starting');
    const container = d3.select('#scatter-plot');
    if (container.empty()) {
        console.error('#scatter-plot container not found');
        return;
    }
    const bounds = container.node().getBoundingClientRect();
    const width = bounds.width;
    const height = 350;
    const margin = { top: 20, right: 30, bottom: 50, left: 60 };

    if (width === 0) {
        console.warn('Container width is 0, possibly hidden or not rendered yet');
    }

    const svg = container.append('svg')
        .attr('width', width)
        .attr('height', height);

    const x = d3.scaleLinear()
        .domain([d3.min(data, d => d.age) - 2, d3.max(data, d => d.age) + 2])
        .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.charges) * 1.05])
        .range([height - margin.bottom, margin.top]);

    // Axes
    svg.append('g')
        .attr('transform', `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(10).tickSize(-height + margin.top + margin.bottom))
        .attr('class', 'axis')
        .selectAll('.tick line').attr('class', 'grid-line');

    svg.append('g')
        .attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('$~s')).tickSize(-width + margin.left + margin.right))
        .attr('class', 'axis')
        .selectAll('.tick line').attr('class', 'grid-line');

    // Dots
    const dots = svg.append('g')
        .selectAll('circle')
        .data(data)
        .enter()
        .append('circle')
        .attr('cx', d => x(d.age))
        .attr('cy', d => y(d.charges))
        .attr('r', 0)
        .attr('fill', d => d.smoker === 'yes' ? colors.smoker : colors.nonSmoker)
        .attr('opacity', 0.6)
        .attr('stroke', '#fff')
        .attr('stroke-width', 0.5);

    dots.transition()
        .duration(1000)
        .delay((d, i) => i * 0.5)
        .attr('r', 4);

    dots.on('mouseover', (event, d) => {
        d3.select(event.currentTarget).attr('opacity', 1).attr('r', 6).attr('stroke-width', 2);
        const tooltip = d3.select('#tooltip');
        tooltip.style('display', 'block')
            .html(`
                <div class="tooltip-row"><span class="tooltip-label">Age:</span><span class="tooltip-value">${d.age}</span></div>
                <div class="tooltip-row"><span class="tooltip-label">Charges:</span><span class="tooltip-value">$${Math.round(d.charges).toLocaleString()}</span></div>
                <div class="tooltip-row"><span class="tooltip-label">BMI:</span><span class="tooltip-value">${d.bmi.toFixed(1)}</span></div>
                <div class="tooltip-row"><span class="tooltip-label">Smoker:</span><span class="tooltip-value">${d.smoker.toUpperCase()}</span></div>
            `);
    })
        .on('mousemove', (event) => {
            tooltip.style('left', (event.pageX + 15) + 'px')
                .style('top', (event.pageY - 15) + 'px');
        })
        .on('mouseleave', (event) => {
            d3.select(event.currentTarget).attr('opacity', 0.6).attr('r', 4).attr('stroke-width', 0.5);
            d3.select('#tooltip').style('display', 'none');
        });
}

/* BAR CHART */
function renderRegionalBarChart(data) {
    console.log('renderRegionalBarChart starting');
    const container = d3.select('#regional-chart');
    if (container.empty()) return;
    const bounds = container.node().getBoundingClientRect();
    const width = bounds.width;
    const height = 300;
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };

    const svg = container.append('svg').attr('width', width).attr('height', height);

    const regionalAvg = d3.groups(data, d => d.region)
        .map(([region, group]) => ({ region, avg: d3.mean(group, g => g.charges) }));

    const x = d3.scaleBand()
        .domain(regionalAvg.map(d => d.region))
        .range([margin.left, width - margin.right])
        .padding(0.3);

    const y = d3.scaleLinear()
        .domain([0, d3.max(regionalAvg, d => d.avg) * 1.1])
        .range([height - margin.bottom, margin.top]);

    svg.append('g')
        .attr('transform', `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x));

    svg.append('g')
        .attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('$~s')));

    const bars = svg.selectAll('.bar')
        .data(regionalAvg)
        .enter()
        .append('rect')
        .attr('class', 'bar')
        .attr('x', d => x(d.region))
        .attr('width', x.bandwidth())
        .attr('fill', colors.nonSmoker)
        .attr('rx', 4)
        .attr('y', height - margin.bottom)
        .attr('height', 0);

    bars.transition()
        .duration(1000)
        .attr('y', d => y(d.avg))
        .attr('height', d => height - margin.bottom - y(d.avg));
}

/* BMI DISTRIBUTION */
function renderBMIDistribution(data) {
    console.log('renderBMIDistribution starting');
    const container = d3.select('#bmi-chart');
    if (container.empty()) return;
    const bounds = container.node().getBoundingClientRect();
    const width = bounds.width;
    const height = 300;
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };

    const svg = container.append('svg').attr('width', width).attr('height', height);

    const x = d3.scaleLinear()
        .domain([15, 55])
        .range([margin.left, width - margin.right]);

    const histogram = d3.histogram()
        .value(d => d.bmi)
        .domain(x.domain())
        .thresholds(x.ticks(20));

    const bins = histogram(data);

    const y = d3.scaleLinear()
        .domain([0, d3.max(bins, d => d.length)])
        .range([height - margin.bottom, margin.top]);

    svg.append('g')
        .attr('transform', `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x));

    svg.append('g')
        .attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(5));

    const bars = svg.selectAll('rect')
        .data(bins)
        .enter()
        .append('rect')
        .attr('x', d => x(d.x0) + 1)
        .attr('width', d => Math.max(0, x(d.x1) - x(d.x0) - 1))
        .attr('fill', colors.smoker)
        .attr('opacity', 0.8)
        .attr('y', height - margin.bottom)
        .attr('height', 0);

    bars.transition()
        .duration(1000)
        .attr('y', d => y(d.length))
        .attr('height', d => height - margin.bottom - y(d.length));
}

function animateEntrance() {
    console.log('animateEntrance starting');
    anime({
        targets: '.kpi-card, .chart-container',
        translateY: [30, 0],
        opacity: [0, 1],
        delay: anime.stagger(100),
        duration: 1000,
        easing: 'easeOutElastic(1, .8)'
    });
}
