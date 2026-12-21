const {expect} = require("chai");
const Chain = require("../mock/chain.js");
const loader = require("../utils/loader");

// Regression test: burn("-N") and burnFrom with a negative value must not mint tokens.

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

describe('ZTP20 burnable template security', function () {
    this.timeout(30000);

    before(async function () {
        const module = await loader('./contracts/', 'specs/ztp20/ztp20-burnable-spec.js');
        query = module.default.query;
        main = module.default.main;
        init = module.default.init;

        Chain.msg.sender = ISSUER;
        init();
        as(ISSUER, 'mint', {account: ALICE, value: '100'});
    });

    it('rejects mint from a non-issuer', () => {
        expect(() => as(ATTACKER, 'mint', {account: ATTACKER, value: '100'})).to.throw('Only contract owner can perform this action.');
    });

    it('rejects burn with a negative amount', () => {
        expect(() => as(ATTACKER, 'burn', {value: '-100'})).to.throw('Arg-value must be greater than 0.');
    });

    it('rejects burnFrom with a negative amount', () => {
        expect(() => as(ATTACKER, 'burnFrom', {account: ALICE, value: '-100'})).to.throw('Arg-value must be greater than 0.');
    });

    it('balances and supply are unchanged', () => {
        expect(balance(ATTACKER)).to.equal('0');
        expect(balance(ALICE)).to.equal('100');
        expect(supply()).to.equal('100');
    });

    it('holder can still burn own tokens', () => {
        as(ALICE, 'burn', {value: '40'});
        expect(balance(ALICE)).to.equal('60');
        expect(supply()).to.equal('60');
    });
});
