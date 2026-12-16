import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, createBoard, createDailyBoard, DAILY_DIMENSIONS, FIRST_DAY, getCountdown, getDailyDimensions, getDayNumber, getNeighbors, getOpened, getRank, getScore, getShareText, getStreak, isSolvable, plantBombs } from '../src/game.ts'
import type { DailyResult } from '../src/types.ts'

const layout = (date: string) => Object.values(createDailyBoard(date).board).map((tile) => tile.isBomb ? '*' : tile.threat.level).join('')

test('a day always gets the same board and different days differ', () => {
    assert.equal(layout('2026-12-16'), layout('2026-12-16'))
    assert.notEqual(layout('2026-12-16'), layout('2026-12-17'))
    // changing this would give players a different board than the one their friends shared
    assert.equal(layout('2026-12-16').length, DAILY_DIMENSIONS.x * DAILY_DIMENSIONS.y)
})

test('two years of daily boards have the right bombs and numbers', () => {
    for (let day = 0; day < 730; day++) {
        const date = addDays(FIRST_DAY, day)
        const { board, start } = createDailyBoard(date)
        const tiles = Object.values(board)
        assert.equal(tiles.filter((tile) => tile.isBomb).length, getDailyDimensions(date).bombs)
        assert.ok(getOpened(board, start).length >= 9)
        tiles.forEach((tile) => assert.equal(tile.threat.level, getNeighbors(board, tile.pos).filter((n) => n.isBomb).length))
    }
})

test('the number of bombs changes by day, but not on days already played', () => {
    const counts = Array.from({length: 365}, (_, day) => getDailyDimensions(addDays('2026-12-17', day)).bombs)
    assert.equal(Math.min(...counts), 18)
    assert.equal(Math.max(...counts), 32)
    assert.equal(new Set(counts).size, 15)
    assert.equal(getDailyDimensions('2026-12-16').bombs, 24)
})

test('a board that needs a guess is not solvable', () => {
    // 5 by 2 with one bomb somewhere in the last column
    const board = createBoard({x: 5, y: 2, bombs: 1})
    board['5,1'].isBomb = true
    getNeighbors(board, board['5,1'].pos).forEach((tile) => { tile.threat.level++ })
    assert.equal(isSolvable(board, board['1,1']), false)
})

test('the first tile stays open on the fullest board', () => {
    const board = createBoard({x: 5, y: 5, bombs: 16})
    plantBombs(board, 16, {x: 3, y: 3})
    assert.equal(board['3,3'].threat.level, 0)
    assert.equal(Object.values(board).filter((tile) => tile.isBomb).length, 16)
})

test('scores and ranks', () => {
    assert.equal(getScore(true, 40, 1), 920)
    assert.equal(getScore(true, 9999, 1), 500)
    assert.equal(getScore(false, 5, 0.99), 494)
    assert.equal(getRank(1000).name, 'Bomb Whisperer')
    assert.equal(getRank(499).name, 'Singed')
    assert.equal(getRank(0).name, 'Stuffy Nose')
})

test('streaks count wins on the day, and today can still be open', () => {
    const result = (won: boolean, onTime = true): DailyResult => ({onTime, startedAt: 0, revealed: [], flagged: [], done: {won, seconds: 1, score: 1}})
    const past = {'2026-12-30': result(true), '2026-12-31': result(true)}
    assert.equal(getStreak(past, '2027-01-01'), 2)
    assert.equal(getStreak({...past, '2027-01-01': result(true)}, '2027-01-01'), 3)
    assert.equal(getStreak({...past, '2027-01-01': result(false)}, '2027-01-01'), 0)
    assert.equal(getStreak({...past, '2026-12-31': result(true, false)}, '2027-01-01'), 0)
    assert.equal(getStreak(past, '2027-01-02'), 0)
    assert.equal(getDayNumber(FIRST_DAY), 1)
})

test('countdown to midnight', () => {
    assert.equal(getCountdown(new Date(2026, 11, 16, 15, 54, 51)), '08:05:09')
    assert.equal(getCountdown(new Date(2026, 11, 31, 23, 59, 59)), '00:00:01')
    assert.equal(getCountdown(new Date(2026, 11, 16)), '24:00:00')
})

test('share text', () => {
    assert.equal(getShareText('2026-12-16', {won: false, seconds: 65, score: 250}, 0.52, 0),
        'Bombsnifferdle #318\n🔥 Singed - 250/1000\n🟩🟩🟩🟩🟩💥⬜⬜⬜⬜\n⏱️ 01:05\nhttps://natewbrooks.github.io/bombsnifferdle/')
    assert.match(getShareText('2026-12-16', {won: true, seconds: 65, score: 870}, 1, 3), /🏆 Master Sniffer - 870\/1000\n(🟩){10}\n⏱️ 01:05 🔥 3/u)
})
