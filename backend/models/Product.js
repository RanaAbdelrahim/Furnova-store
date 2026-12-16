const mongoose = require('mongoose');

const IMAGE_PATTERN = /^(https?:\/\/|\/|assets\/|images\/)[^\s<>"']+$/i;

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, minlength: [2, 'Name must be at least 2 characters'], maxlength: [100, 'Name must be at most 100 characters'] },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: [10, 'Description must be at least 10 characters'], maxlength: [2000, 'Description must be at most 2000 characters'] },
    price: { type: Number, required: [true, 'Price is required'], min: [0.01, 'Price must be greater than 0'] },
    oldPrice: { type: Number, min: [0, 'Old price cannot be negative'], default: null }, // shows a "-x%" sale tag when set
    category: { type: String, required: [true, 'Category is required'], trim: true, minlength: [2, 'Category must be at least 2 characters'], maxlength: [40, 'Category must be at most 40 characters'], index: true },
    image: { type: String, trim: true, match: [IMAGE_PATTERN, 'Image must be a path like assets/images/products/x.jpg or an http(s) URL'] }, // main image
    images: { type: [{ type: String, trim: true, match: [IMAGE_PATTERN, 'Each image must be a path or an http(s) URL'] }], default: [] }, // gallery
    material: { type: String, trim: true, maxlength: 120, default: '' },
    dimensions: {
      width: { type: Number, min: 0, default: 0 },
      depth: { type: Number, min: 0, default: 0 },
      height: { type: Number, min: 0, default: 0 }
    },
    colors: { type: [{ type: String, trim: true, maxlength: 40 }], default: [] },
    stock: { type: Number, required: [true, 'Stock is required'], min: [0, 'Stock cannot be negative'], validate: { validator: Number.isInteger, message: 'Stock must be a whole number' }, default: 0 },
    rating: { type: Number, min: [0, 'Rating must be between 0 and 5'], max: [5, 'Rating must be between 0 and 5'], default: 0 },
    reviews: { type: Number, min: 0, default: 0 },
    popularity: { type: Number, min: 0, default: 0 }, 
    isFeatured: { type: Boolean, default: false, index: true } 
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

productSchema.pre('validate', function (next) {
  if (!this.image && this.images.length) this.image = this.images[0];
  if (this.image) this.images = [this.image, ...this.images.filter((i) => i !== this.image)];
  if (!this.image) this.invalidate('image', 'At least one product image is required');
  if (this.oldPrice != null && this.oldPrice !== 0 && this.oldPrice <= this.price) {
    this.invalidate('oldPrice', 'Old price must be higher than the current price (or empty)');
  }
  if (!this.oldPrice) this.oldPrice = null;
  next();
});

productSchema.index({ name: 'text', description: 'text', material: 'text' });

productSchema.set('toJSON', { virtuals: true, versionKey: false }); 

module.exports = mongoose.model('Product', productSchema);
