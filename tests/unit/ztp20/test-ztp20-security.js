const {expect} = require("chai");
const Chain = require("../mock/chain.js");
const loader = require("../utils/loader");

// Regression tests for the ZTP-20 template security fixes:
// 1. negative / zero / non-numeric amounts are rejected
// 2. mint and burn are restricted to the issuer

const ISSUER = 'ZTX3PvxmoPfASRGCgvCi2ZtEp6spFxmoSxNLP';
const ALICE = 'ZTX3UxFtbsB4yoW7tkm8rmusvtdXorFnYVXgf';
const ATTACKER = 'ZTX3PSwUt4KT8wQFXA7CygQDFaxLpQfWTScHh';

let query, main, init;

const as = (sender, method, params) => {
    Chain.msg.sender = sender;
    return main(JSON.stringify({method: method, params: params}));
};
const balance = (account) => JSON.parse(query(JSON.stringify({method: 'balanceOf', params: {account: account}})));
const supply = () => JSON.parse(query(JSON.stringify({method: 'totalSupply'})));
const allowanceOf = (owner, spender) => JSON.parse(query(JSON.stringify({method: 'allowance', params: {owner: owner, spender: spender}})));

describe('ZTP20 template security', function () {
    this.timeout(30000);

    before(async function () {
        const module = await loader('./contracts/', 'specs/ztp20/ztp20-spec.js');
        query = module.default.query;
        main = module.default.main;
        init = module.default.init;

        Chain.msg.sender = ISSUER;
        init();
        as(ISSUER, 'mint', {account: ISSUER, value: '1000'});
        as(ISSUER, 'transfer', {to: ALICE, value: '300'});
    });

    it('issuer can mint and transfer normally', () => {
        expect(balance(ISSUER)).to.equal('700');
        expect(balance(ALICE)).to.equal('300');
        expect(supply()).to.equal('1000');
    });

    it('rejects mint from a non-issuer', () => {
        expect(() => as(ATTACKER, 'mint', {account: ATTACKER, value: '1000'})).to.throw('Only contract owner can perform this action.');
    });

    it('rejects burn from a non-issuer', () => {
        expect(() => as(ATTACKER, 'burn', {account: ALICE, value: '100'})).to.throw('Only contract owner can perform this action.');
    });

    it('rejects transfer with a negative amount', () => {
        expect(() => as(ISSUER, 'transfer', {to: ALICE, value: '-100'})).to.throw('Arg-value must be greater than 0.');
    });

    it('rejects transfer with a zero amount', () => {
        expect(() => as(ISSUER, 'transfer', {to: ALICE, value: '0'})).to.throw('Arg-value must be greater than 0.');
    });


    it('rejects transferFrom with a negative amount and no allowance', () => {
        expect(() => as(ATTACKER, 'transferFrom', {from: ATTACKER, to: ALICE, value: '-100'})).to.throw('Arg-value must be greater than 0.');
    });

    it('rejects issuer mint and burn with a negative amount', () => {
        expect(() => as(ISSUER, 'mint', {account: ALICE, value: '-100'})).to.throw('Arg-value must be greater than 0.');
        expect(() => as(ISSUER, 'burn', {account: ALICE, value: '-100'})).to.throw('Arg-value must be greater than 0.');
    });

    it('rejects a negative approval but allows revoking with zero', () => {
        expect(() => as(ALICE, 'approve', {spender: ATTACKER, value: '-5'})).to.throw('Arg-value must be >= 0.');
        as(ALICE, 'approve', {spender: ATTACKER, value: '0'});
        expect(allowanceOf(ALICE, ATTACKER)).to.equal('0');
    });

    it('balances and supply are unchanged after the rejected attacks', () => {
        expect(balance(ISSUER)).to.equal('700');
        expect(balance(ALICE)).to.equal('300');
        expect(balance(ATTACKER)).to.equal('0');
        expect(supply()).to.equal('1000');
    });

    it('transferFrom still works with a valid allowance', () => {
        as(ALICE, 'approve', {spender: ATTACKER, value: '50'});
        as(ATTACKER, 'transferFrom', {from: ALICE, to: ATTACKER, value: '50'});
        expect(balance(ALICE)).to.equal('250');
        expect(balance(ATTACKER)).to.equal('50');
        expect(allowanceOf(ALICE, ATTACKER)).to.equal('0');
    });

    it('issuer can still burn', () => {
        as(ISSUER, 'burn', {account: ISSUER, value: '200'});
        expect(balance(ISSUER)).to.equal('500');
        expect(supply()).to.equal('800');
    });
});
