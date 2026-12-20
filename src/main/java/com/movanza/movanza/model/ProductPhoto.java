package com.movanza.movanza.model;

import jakarta.persistence.*;

@Entity
@Table(name = "product_photo")
public class ProductPhoto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String path;

    private boolean isMain = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    public ProductPhoto() {
    }

    public ProductPhoto(String path, boolean isMain, Product product) {
        this.path = path;
        this.isMain = isMain;
        this.product = product;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPath() { return path; }
    public void setPath(String path) { this.path = path; }

    public Boolean getisMain() { return isMain; }
    public void setisMain(boolean isMain) { this.isMain = isMain; }


    public boolean isMain() { return isMain; }
    public void setMain(boolean main) { this.isMain = main; }

    public Product getProduct() { return product; }
    public void setProduct(Product product) { this.product = product; }

}
