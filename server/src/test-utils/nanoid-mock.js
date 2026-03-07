const nanoid = () => 'mock-nanoid-id-' + Math.random().toString(36).substr(2, 9);
const customAlphabet = () => () => 'mock-custom-id';

module.exports = {
    nanoid,
    customAlphabet
};
